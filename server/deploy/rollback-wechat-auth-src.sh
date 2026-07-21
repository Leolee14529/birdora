#!/usr/bin/env bash
set -Eeuo pipefail
set +x
umask 077

readonly API_PROCESS="birdora-api"
readonly WORKER_PROCESS="birdora-recognition-worker"
readonly WEB_PROCESS="birdora-web-auth"

die() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || die "required command is missing: $1"
}

pm2_value() {
  local process_name="$1"
  local field="$2"
  pm2 jlist | PM2_TARGET="$process_name" PM2_FIELD="$field" node -e '
    let raw = ""
    process.stdin.setEncoding("utf8")
    process.stdin.on("data", (chunk) => { raw += chunk })
    process.stdin.on("end", () => {
      const list = JSON.parse(raw)
      const matches = list.filter((entry) => entry.name === process.env.PM2_TARGET)
      if (matches.length !== 1) process.exit(2)
      const item = matches[0]
      const env = item.pm2_env || {}
      switch (process.env.PM2_FIELD) {
        case "cwd":
          process.stdout.write(String(env.pm_cwd || ""))
          break
        case "online":
          process.stdout.write(env.status === "online" && Number(item.pid) > 0 ? "1" : "0")
          break
        case "state":
          process.stdout.write([item.pid || 0, env.status || "", env.restart_time || 0].join(":"))
          break
        case "port": {
          const port = Number(env.PORT)
          process.stdout.write(Number.isSafeInteger(port) && port > 0 && port < 65536 ? String(port) : "")
          break
        }
        default:
          process.exit(3)
      }
    })
  '
}

env_port() {
  ENV_FILE="$1" node -e '
    const fs = require("node:fs")
    const text = fs.readFileSync(process.env.ENV_FILE, "utf8")
    const match = text.match(/^\s*PORT\s*=\s*["\x27]?([0-9]+)["\x27]?\s*$/m)
    const port = Number(match?.[1] || 3000)
    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) process.exit(2)
    process.stdout.write(String(port))
  '
}

wait_for_health() {
  local port="$1"
  local output="$2"
  local attempt
  for attempt in $(seq 1 15); do
    if curl --fail --silent --show-error --max-time 4 \
      "http://127.0.0.1:${port}/api/health" >"$output"; then
      return 0
    fi
    sleep 1
  done
  return 1
}

[[ $# -eq 1 ]] || die "usage: $0 <rollback-directory>"
[[ "${EUID}" -eq 0 ]] || die "run this script as root"

for command_name in node pm2 sha256sum curl cp mv chown realpath seq stat flock mkdir; do
  require_command "$command_name"
done

node -e '
  const [major, minor] = process.versions.node.split(".").map(Number)
  const supported = (major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major > 22
  if (!supported) process.exit(1)
' || die "Node.js must satisfy ^20.19.0 or >=22.12.0"

readonly API_CWD="$(pm2_value "$API_PROCESS" cwd)"
readonly WORKER_CWD="$(pm2_value "$WORKER_PROCESS" cwd)"
[[ -n "$API_CWD" && "$API_CWD" == "$WORKER_CWD" ]] || die "Birdora PM2 working directories do not match"
case "$API_CWD" in
  /root/birdora-server|/opt/birdora-server) ;;
  *) die "unexpected Birdora working directory: $API_CWD" ;;
esac
readonly LIVE="$API_CWD"
readonly LIVE_PARENT="$(dirname "$LIVE")"

exec 9>"${LIVE}.wechat-auth-deploy.lock"
flock -n 9 || die "another Birdora authentication deployment or rollback is running"

readonly BACKUP_ROOT="$(realpath -m "${BIRDORA_BACKUP_ROOT:-${LIVE_PARENT}/birdora-rollbacks}")"
readonly BACKUP="$(realpath -e "$1")"
case "$BACKUP" in
  "$BACKUP_ROOT"/birdora-auth-*) ;;
  *) die "rollback directory is outside the expected Birdora backup root" ;;
esac

[[ -d "$BACKUP/src" ]] || die "rollback src directory is missing"
[[ -f "$BACKUP/.env" ]] || die "rollback .env is missing"
[[ -f "$BACKUP/immutable.sha256" ]] || die "rollback immutable checksum file is missing"
[[ "$(pm2_value "$WEB_PROCESS" online)" == "1" ]] || die "$WEB_PROCESS is not online before rollback"
sha256sum -c "$BACKUP/immutable.sha256" >/dev/null || die "immutable production files changed after deployment"

readonly UTC="$(date -u +%Y%m%dT%H%M%SZ)"
readonly RESTORE_SRC="${LIVE_PARENT}/.birdora-rollback-${UTC}-src"
readonly RESTORE_ENV="${LIVE_PARENT}/.birdora-rollback-${UTC}.env"
readonly FAILED="${BACKUP}/failed-after-release-${UTC}"
[[ ! -e "$RESTORE_SRC" && ! -e "$RESTORE_ENV" && ! -e "$FAILED" ]] || die "rollback working paths already exist"
readonly LIVE_DEVICE="$(stat -c %d "$LIVE")"
[[ "$(stat -c %d "$BACKUP")" == "$LIVE_DEVICE" ]] || die "rollback directory is on a different filesystem"
[[ "$(stat -c %d "$LIVE_PARENT")" == "$LIVE_DEVICE" ]] || die "rollback staging parent is on a different filesystem"

cp -a "$BACKUP/src" "$RESTORE_SRC"
chown -R --reference="$LIVE/src" "$RESTORE_SRC"
cp -a "$BACKUP/.env" "$RESTORE_ENV"
chown --reference="$LIVE/.env" "$RESTORE_ENV"
chmod 600 "$RESTORE_ENV"
mkdir -p "$FAILED"
chmod 700 "$FAILED"

readonly WEB_STATE_BEFORE="$(pm2_value "$WEB_PROCESS" state 2>/dev/null || printf 'absent')"
readonly PM2_PORT="$(pm2_value "$API_PROCESS" port)"
readonly PORT="${PM2_PORT:-$(env_port "$RESTORE_ENV")}"

CURRENT_SRC_MOVED=0
CURRENT_ENV_MOVED=0
RESTORE_SRC_INSTALLED=0
RESTORE_ENV_INSTALLED=0

recover_failed_rollback() {
  local rc=$?
  trap - EXIT INT TERM
  if [[ "$rc" -ne 0 && ( "$CURRENT_SRC_MOVED" == "1" || "$CURRENT_ENV_MOVED" == "1" ) ]]; then
    set +e
    local recovery_failed=0
    local rejected="${BACKUP}/rollback-attempt-failed-${UTC}"
    mkdir -p "$rejected" || recovery_failed=1
    chmod 700 "$rejected" || recovery_failed=1
    if [[ "$RESTORE_SRC_INSTALLED" == "1" && -d "$LIVE/src" ]]; then
      mv "$LIVE/src" "$rejected/src" || recovery_failed=1
    fi
    if [[ "$CURRENT_SRC_MOVED" == "1" && -d "$FAILED/src" ]]; then
      mv "$FAILED/src" "$LIVE/src" || recovery_failed=1
    fi
    if [[ "$RESTORE_ENV_INSTALLED" == "1" && -f "$LIVE/.env" ]]; then
      mv "$LIVE/.env" "$rejected/.env" || recovery_failed=1
    fi
    if [[ "$CURRENT_ENV_MOVED" == "1" && -f "$FAILED/.env" ]]; then
      mv "$FAILED/.env" "$LIVE/.env" || recovery_failed=1
    fi
    pm2 reload "$API_PROCESS" >/dev/null 2>&1 || recovery_failed=1
    pm2 reload "$WORKER_PROCESS" >/dev/null 2>&1 || recovery_failed=1
    wait_for_health "$PORT" "$BACKUP/health-after-rollback-recovery-${UTC}.json" || recovery_failed=1
    [[ "$(pm2_value "$API_PROCESS" online 2>/dev/null)" == "1" ]] || recovery_failed=1
    [[ "$(pm2_value "$WORKER_PROCESS" online 2>/dev/null)" == "1" ]] || recovery_failed=1
    sha256sum -c "$BACKUP/immutable.sha256" >/dev/null 2>&1 || recovery_failed=1
    [[ "$(pm2_value "$WEB_PROCESS" state 2>/dev/null)" == "$WEB_STATE_BEFORE" ]] || recovery_failed=1
    local recovery_api_state
    local recovery_worker_state
    recovery_api_state="$(pm2_value "$API_PROCESS" state 2>/dev/null)" || recovery_failed=1
    recovery_worker_state="$(pm2_value "$WORKER_PROCESS" state 2>/dev/null)" || recovery_failed=1
    sleep 10
    wait_for_health "$PORT" "$BACKUP/health-stable-after-rollback-recovery-${UTC}.json" || recovery_failed=1
    [[ "$(pm2_value "$API_PROCESS" state 2>/dev/null)" == "$recovery_api_state" ]] || recovery_failed=1
    [[ "$(pm2_value "$WORKER_PROCESS" state 2>/dev/null)" == "$recovery_worker_state" ]] || recovery_failed=1
    [[ "$(pm2_value "$WEB_PROCESS" state 2>/dev/null)" == "$WEB_STATE_BEFORE" ]] || recovery_failed=1
    if [[ "$recovery_failed" == "0" ]]; then
      printf 'Rollback attempt failed; previous release restored. Inspect %s\n' "$rejected" >&2
    else
      printf 'ROLLBACK RECOVERY FAILED; inspect %s, %s and %s immediately\n' "$LIVE" "$FAILED" "$rejected" >&2
    fi
  fi
  exit "$rc"
}

trap recover_failed_rollback EXIT
trap 'exit 130' INT TERM

mv "$LIVE/src" "$FAILED/src"
CURRENT_SRC_MOVED=1
mv "$RESTORE_SRC" "$LIVE/src"
RESTORE_SRC_INSTALLED=1
mv "$LIVE/.env" "$FAILED/.env"
CURRENT_ENV_MOVED=1
mv "$RESTORE_ENV" "$LIVE/.env"
RESTORE_ENV_INSTALLED=1

pm2 reload "$API_PROCESS"
pm2 reload "$WORKER_PROCESS"
wait_for_health "$PORT" "$BACKUP/health-after-manual-rollback-${UTC}.json"
[[ "$(pm2_value "$API_PROCESS" online)" == "1" ]] || die "$API_PROCESS did not remain online"
[[ "$(pm2_value "$WORKER_PROCESS" online)" == "1" ]] || die "$WORKER_PROCESS did not remain online"
sha256sum -c "$BACKUP/immutable.sha256" >/dev/null

readonly WEB_STATE_AFTER="$(pm2_value "$WEB_PROCESS" state 2>/dev/null || printf 'absent')"
[[ "$WEB_STATE_AFTER" == "$WEB_STATE_BEFORE" ]] || die "$WEB_PROCESS changed during rollback"

readonly API_STABLE_STATE="$(pm2_value "$API_PROCESS" state)"
readonly WORKER_STABLE_STATE="$(pm2_value "$WORKER_PROCESS" state)"
sleep 10
wait_for_health "$PORT" "$BACKUP/health-stable-after-manual-rollback-${UTC}.json"
[[ "$(pm2_value "$API_PROCESS" state)" == "$API_STABLE_STATE" ]] || die "$API_PROCESS changed during the stability window"
[[ "$(pm2_value "$WORKER_PROCESS" state)" == "$WORKER_STABLE_STATE" ]] || die "$WORKER_PROCESS changed during the stability window"
[[ "$(pm2_value "$WEB_PROCESS" state)" == "$WEB_STATE_BEFORE" ]] || die "$WEB_PROCESS changed during the stability window"

trap - EXIT INT TERM
printf 'rollback-ok restored=%s failed-release=%s\n' "$BACKUP" "$FAILED"
