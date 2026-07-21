#!/usr/bin/env bash
set -Eeuo pipefail
set +x
umask 077

readonly RELEASE_VERSION="1.1.1"
readonly EXPECTED_APPID="wx4a30249137bfa8dc"
readonly API_PROCESS="birdora-api"
readonly WORKER_PROCESS="birdora-recognition-worker"
readonly WEB_PROCESS="birdora-web-auth"
readonly BASELINE_PACKAGE_SHA="dafce37fffcc52d5afce2882424f2f456e9835b69cdcf8f6c3284e5edf4c2829"
readonly BASELINE_LOCK_SHA="c17ec0fbbb8829a313d927a61980a238e8fd772a37f11b3fe08d57a2d0bb2208"
readonly BASELINE_PRISMA_SHA="d3eed11e662638edb24b7593c4b69b264678c0977a1acd181c69920f6836ba3a"
readonly DEFAULT_REQUIRED_BACKUP="/root/deploy-backups/birdora-20260721T132711Z-ccf3ac21"

usage() {
  printf 'Usage: %s <src-artifact.tar.gz> <sha256>\n' "$0" >&2
  printf 'The script prompts for WX_APPSECRET without echoing it.\n' >&2
  exit 64
}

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
        case "auth-overrides": {
          const keys = ["WX_APPID", "WX_APPSECRET", "APP_VERSION"]
          process.stdout.write(keys.some((key) => Object.hasOwn(env, key)) ? "1" : "0")
          break
        }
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

[[ $# -eq 2 ]] || usage
[[ "${EUID}" -eq 0 ]] || die "run this script as root"

readonly ARTIFACT="$1"
readonly EXPECTED_SHA="${2,,}"

for command_name in node pm2 tar sha256sum curl find cp mv chown stat seq env rm flock; do
  require_command "$command_name"
done

node -e '
  const [major, minor] = process.versions.node.split(".").map(Number)
  const supported = (major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major > 22
  if (!supported) process.exit(1)
' || die "Node.js must satisfy ^20.19.0 or >=22.12.0"

[[ -f "$ARTIFACT" ]] || die "artifact is not a regular file"
[[ "$EXPECTED_SHA" =~ ^[0-9a-f]{64}$ ]] || die "expected SHA-256 is invalid"

readonly ACTUAL_SHA="$(sha256sum "$ARTIFACT" | awk '{print tolower($1)}')"
[[ "$ACTUAL_SHA" == "$EXPECTED_SHA" ]] || die "artifact SHA-256 mismatch"

while IFS= read -r entry; do
  [[ -n "$entry" ]] || continue
  [[ "$entry" == "src/" || "$entry" == src/* ]] || die "artifact contains a path outside src/"
  [[ "$entry" != /* && "$entry" != ../* && "$entry" != */../* && "$entry" != */.. ]] || \
    die "artifact contains an unsafe path"
done < <(tar -tzf "$ARTIFACT")

readonly API_CWD="$(pm2_value "$API_PROCESS" cwd)"
readonly WORKER_CWD="$(pm2_value "$WORKER_PROCESS" cwd)"
[[ -n "$API_CWD" && "$API_CWD" == "$WORKER_CWD" ]] || die "Birdora PM2 working directories do not match"
case "$API_CWD" in
  /root/birdora-server|/opt/birdora-server) ;;
  *) die "unexpected Birdora working directory: $API_CWD" ;;
esac
readonly LIVE="$API_CWD"

exec 9>"${LIVE}.wechat-auth-deploy.lock"
flock -n 9 || die "another Birdora authentication deployment or rollback is running"

[[ "$(pm2_value "$API_PROCESS" online)" == "1" ]] || die "$API_PROCESS is not online"
[[ "$(pm2_value "$WORKER_PROCESS" online)" == "1" ]] || die "$WORKER_PROCESS is not online"
[[ "$(pm2_value "$WEB_PROCESS" online)" == "1" ]] || die "$WEB_PROCESS is not online before deployment"
[[ "$(pm2_value "$API_PROCESS" auth-overrides)" == "0" ]] || \
  die "PM2 overrides WX_APPID, WX_APPSECRET or APP_VERSION; update the original PM2 environment source instead"

[[ -d "$LIVE/src" ]] || die "active src directory is missing"
[[ -d "$LIVE/node_modules" ]] || die "active node_modules directory is missing"
[[ -r "$LIVE/.env" ]] || die "active .env is missing"
[[ -f "$LIVE/package-lock.json" ]] || die "active package-lock.json is missing"
[[ -f "$LIVE/prisma/schema.prisma" ]] || die "active Prisma schema is missing"

readonly REQUIRED_BACKUP="${BIRDORA_REQUIRED_BACKUP:-$DEFAULT_REQUIRED_BACKUP}"
[[ -d "$REQUIRED_BACKUP" && -r "$REQUIRED_BACKUP" ]] || die "required pre-deployment backup is unavailable: $REQUIRED_BACKUP"
[[ -n "$(find "$REQUIRED_BACKUP" -maxdepth 3 -type f -print -quit)" ]] || die "required pre-deployment backup is empty"

[[ "$(sha256sum "$LIVE/package.json" | awk '{print tolower($1)}')" == "$BASELINE_PACKAGE_SHA" ]] || \
  die "active package.json does not match the reviewed production baseline"
[[ "$(sha256sum "$LIVE/package-lock.json" | awk '{print tolower($1)}')" == "$BASELINE_LOCK_SHA" ]] || \
  die "active package-lock.json does not match the reviewed production baseline"
[[ "$(sha256sum "$LIVE/prisma/schema.prisma" | awk '{print tolower($1)}')" == "$BASELINE_PRISMA_SHA" ]] || \
  die "active Prisma schema does not match the reviewed production baseline"

readonly LIVE_PARENT="$(dirname "$LIVE")"
readonly UTC="$(date -u +%Y%m%dT%H%M%SZ)"
readonly RELEASE_ID="birdora-auth-${RELEASE_VERSION}-${ACTUAL_SHA:0:12}-${UTC}"
readonly STAGE_ROOT="${BIRDORA_STAGE_ROOT:-${LIVE_PARENT}/birdora-staging}"
readonly BACKUP_ROOT="${BIRDORA_BACKUP_ROOT:-${LIVE_PARENT}/birdora-rollbacks}"
readonly STAGE="${STAGE_ROOT}/${RELEASE_ID}"
readonly BACKUP="${BACKUP_ROOT}/${RELEASE_ID}"
readonly NEW_SRC="${LIVE_PARENT}/.${RELEASE_ID}-src-new"
readonly NEXT_ENV="${STAGE}/.env.next"

[[ ! -e "$STAGE" && ! -e "$BACKUP" && ! -e "$NEW_SRC" ]] || die "release paths already exist"
mkdir -p "$STAGE" "$BACKUP"
chmod 700 "$STAGE" "$BACKUP"
readonly LIVE_DEVICE="$(stat -c %d "$LIVE")"
[[ "$(stat -c %d "$STAGE")" == "$LIVE_DEVICE" ]] || die "stage directory is on a different filesystem"
[[ "$(stat -c %d "$BACKUP")" == "$LIVE_DEVICE" ]] || die "backup directory is on a different filesystem"

SWAP_STARTED=0
cleanup_preflight_secret() {
  local rc=$?
  trap - EXIT INT TERM
  if [[ "$rc" -ne 0 && "$SWAP_STARTED" == "0" ]]; then
    rm -f "$NEXT_ENV" "$STAGE/.env"
    printf 'Preflight stopped before production changes; temporary secret copy removed. Stage retained at %s\n' "$STAGE" >&2
  fi
  exit "$rc"
}
trap cleanup_preflight_secret EXIT
trap 'exit 130' INT TERM

tar --no-same-owner -xzf "$ARTIFACT" -C "$STAGE"
[[ -f "$STAGE/src/server.js" ]] || die "server entry point is missing from artifact"
[[ -f "$STAGE/src/integrations/wechat/code2Session.client.js" ]] || die "WeChat gateway is missing from artifact"
[[ -f "$STAGE/src/middlewares/rateLimit.js" ]] || die "auth rate limiter is missing from artifact"
[[ -z "$(find "$STAGE/src" -type l -print -quit)" ]] || die "artifact contains a symbolic link"
ln -s "$LIVE/package.json" "$STAGE/package.json"

while IFS= read -r -d '' file; do
  node --check "$file" >/dev/null
done < <(find "$STAGE/src" -type f -name '*.js' -print0)

cp -a "$LIVE/.env" "$NEXT_ENV"
chmod 600 "$NEXT_ENV"
chown --reference="$LIVE/.env" "$NEXT_ENV"

printf 'Enter the production WX_APPSECRET (input is hidden): ' >&2
IFS= read -r -s WX_APPSECRET_INPUT
printf '\n' >&2
[[ "$WX_APPSECRET_INPUT" =~ ^[0-9a-fA-F]{32}$ ]] || die "WX_APPSECRET must be exactly 32 hexadecimal characters"

ENV_FILE="$NEXT_ENV" \
WX_APPID_VALUE="$EXPECTED_APPID" \
WX_APPSECRET_VALUE="$WX_APPSECRET_INPUT" \
APP_VERSION_VALUE="$RELEASE_VERSION" \
node <<'NODE'
const fs = require('node:fs')
const file = process.env.ENV_FILE
let text = fs.readFileSync(file, 'utf8')

function setValue(key, value) {
  const line = `${key}=${JSON.stringify(value)}`
  const pattern = new RegExp(`^\\s*${key}\\s*=.*$`, 'm')
  text = pattern.test(text) ? text.replace(pattern, line) : `${text.replace(/\\s*$/, '')}\\n${line}\\n`
}

setValue('WX_APPID', process.env.WX_APPID_VALUE)
setValue('WX_APPSECRET', process.env.WX_APPSECRET_VALUE)
setValue('APP_VERSION', process.env.APP_VERSION_VALUE)
fs.writeFileSync(file, text, { mode: 0o600 })
NODE

unset WX_APPSECRET_INPUT WX_APPSECRET_VALUE

ln -s "$LIVE/node_modules" "$STAGE/node_modules"
ln -s "$NEXT_ENV" "$STAGE/.env"

readonly CONFIG_VERSION="$(
  cd "$STAGE"
  env -i PATH="$PATH" HOME="${HOME:-/root}" DOTENV_CONFIG_QUIET=true NODE_ENV=production \
    node --input-type=module <<'NODE' | tail -n 1
import config, { assertProductionConfig } from './src/config/index.js'
assertProductionConfig()
console.log(config.appVersion)
NODE
)"
[[ "$CONFIG_VERSION" == "$RELEASE_VERSION" ]] || die "staged version check failed"

(
  cd "$STAGE"
  env -i PATH="$PATH" HOME="${HOME:-/root}" DOTENV_CONFIG_QUIET=true NODE_ENV=production \
    node --input-type=module <<'NODE'
import config from './src/config/index.js'
import { createWechatCode2SessionClient } from './src/integrations/wechat/code2Session.client.js'

const client = createWechatCode2SessionClient({
  appid: config.wx.appid,
  appsecret: config.wx.appsecret,
  timeoutMs: config.wx.code2SessionTimeoutMs
})

try {
  await client.exchange('birdora_deploy_probe_invalid_code')
  throw new Error('unexpected code2Session success')
} catch (error) {
  if (error?.kind !== 'invalid_code') {
    throw new Error('code2Session credential check failed')
  }
}

console.log('code2session-credential-check=ok')
NODE
)

readonly PM2_PORT="$(pm2_value "$API_PROCESS" port)"
readonly PORT="${PM2_PORT:-$(env_port "$NEXT_ENV")}"
curl --fail --silent --show-error --max-time 5 \
  "http://127.0.0.1:${PORT}/api/health" >"$BACKUP/health-before.json"

readonly WEB_STATE_BEFORE="$(pm2_value "$WEB_PROCESS" state 2>/dev/null || printf 'absent')"
sha256sum "$LIVE/package.json" "$LIVE/package-lock.json" "$LIVE/prisma/schema.prisma" \
  >"$BACKUP/immutable.sha256"

cp -a "$STAGE/src" "$NEW_SRC"
chown -R --reference="$LIVE/src" "$NEW_SRC"

OLD_SRC_MOVED=0
NEW_SRC_INSTALLED=0
OLD_ENV_MOVED=0
NEW_ENV_INSTALLED=0
WORKER_RELOADED=0

rollback_on_error() {
  local rc=$?
  trap - EXIT INT TERM
  if [[ "$rc" -ne 0 && ( "$OLD_SRC_MOVED" == "1" || "$OLD_ENV_MOVED" == "1" ) ]]; then
    set +e
    local rollback_failed=0
    local failed_dir="${BACKUP}/failed-release"
    mkdir -p "$failed_dir" || rollback_failed=1
    chmod 700 "$failed_dir" || rollback_failed=1
    if [[ "$NEW_SRC_INSTALLED" == "1" && -d "$LIVE/src" ]]; then
      mv "$LIVE/src" "$failed_dir/src" || rollback_failed=1
    fi
    if [[ "$OLD_SRC_MOVED" == "1" && -d "$BACKUP/src" ]]; then
      mv "$BACKUP/src" "$LIVE/src" || rollback_failed=1
    fi
    if [[ "$NEW_ENV_INSTALLED" == "1" && -f "$LIVE/.env" ]]; then
      mv "$LIVE/.env" "$failed_dir/.env" || rollback_failed=1
    fi
    if [[ "$OLD_ENV_MOVED" == "1" && -f "$BACKUP/.env" ]]; then
      mv "$BACKUP/.env" "$LIVE/.env" || rollback_failed=1
    fi
    pm2 reload "$API_PROCESS" >/dev/null 2>&1 || rollback_failed=1
    if [[ "$WORKER_RELOADED" == "1" ]]; then
      pm2 reload "$WORKER_PROCESS" >/dev/null 2>&1 || rollback_failed=1
    fi
    wait_for_health "$PORT" "$BACKUP/health-after-auto-rollback.json" || rollback_failed=1
    [[ "$(pm2_value "$API_PROCESS" online 2>/dev/null)" == "1" ]] || rollback_failed=1
    [[ "$(pm2_value "$WORKER_PROCESS" online 2>/dev/null)" == "1" ]] || rollback_failed=1
    sha256sum -c "$BACKUP/immutable.sha256" >/dev/null 2>&1 || rollback_failed=1
    [[ "$(pm2_value "$WEB_PROCESS" state 2>/dev/null)" == "$WEB_STATE_BEFORE" ]] || rollback_failed=1
    local rollback_api_state
    local rollback_worker_state
    rollback_api_state="$(pm2_value "$API_PROCESS" state 2>/dev/null)" || rollback_failed=1
    rollback_worker_state="$(pm2_value "$WORKER_PROCESS" state 2>/dev/null)" || rollback_failed=1
    sleep 10
    wait_for_health "$PORT" "$BACKUP/health-stable-after-auto-rollback.json" || rollback_failed=1
    [[ "$(pm2_value "$API_PROCESS" state 2>/dev/null)" == "$rollback_api_state" ]] || rollback_failed=1
    [[ "$(pm2_value "$WORKER_PROCESS" state 2>/dev/null)" == "$rollback_worker_state" ]] || rollback_failed=1
    [[ "$(pm2_value "$WEB_PROCESS" state 2>/dev/null)" == "$WEB_STATE_BEFORE" ]] || rollback_failed=1
    if [[ "$rollback_failed" == "0" ]]; then
      printf 'Automatic rollback completed; failed release preserved at %s\n' "$failed_dir" >&2
    else
      printf 'AUTOMATIC ROLLBACK FAILED; inspect %s and %s before any further action\n' "$LIVE" "$BACKUP" >&2
    fi
  fi
  exit "$rc"
}

trap - EXIT INT TERM
SWAP_STARTED=1
trap rollback_on_error EXIT
trap 'exit 130' INT TERM

mv "$LIVE/src" "$BACKUP/src"
OLD_SRC_MOVED=1
mv "$NEW_SRC" "$LIVE/src"
NEW_SRC_INSTALLED=1
mv "$LIVE/.env" "$BACKUP/.env"
OLD_ENV_MOVED=1
mv "$NEXT_ENV" "$LIVE/.env"
NEW_ENV_INSTALLED=1

pm2 reload "$API_PROCESS"
wait_for_health "$PORT" "$BACKUP/health-after.json"

HEALTH_FILE="$BACKUP/health-after.json" EXPECTED_VERSION="$RELEASE_VERSION" \
node <<'NODE'
const fs = require('node:fs')
const body = JSON.parse(fs.readFileSync(process.env.HEALTH_FILE, 'utf8'))
if (body.code !== 0 || body.data?.version !== process.env.EXPECTED_VERSION) {
  throw new Error('API health/version check failed')
}
NODE

AUTH_STATUS="$(
  curl --silent --show-error --max-time 5 \
    --output "$BACKUP/wx-empty-response.json" \
    --write-out '%{http_code}' \
    --request POST \
    --header 'Content-Type: application/json' \
    --data '{}' \
    "http://127.0.0.1:${PORT}/api/auth/wx-login"
)"
[[ "$AUTH_STATUS" == "400" ]] || die "wx-login empty-code HTTP check failed"

RESPONSE_FILE="$BACKUP/wx-empty-response.json" node <<'NODE'
const fs = require('node:fs')
const body = JSON.parse(fs.readFileSync(process.env.RESPONSE_FILE, 'utf8'))
if (body.code !== 400 || body.message !== '缺少 code') {
  throw new Error('wx-login empty-code response check failed')
}
NODE

WORKER_RELOADED=1
pm2 reload "$WORKER_PROCESS"
[[ "$(pm2_value "$API_PROCESS" online)" == "1" ]] || die "$API_PROCESS did not remain online"
[[ "$(pm2_value "$WORKER_PROCESS" online)" == "1" ]] || die "$WORKER_PROCESS did not remain online"
sha256sum -c "$BACKUP/immutable.sha256" >/dev/null

readonly WEB_STATE_AFTER="$(pm2_value "$WEB_PROCESS" state 2>/dev/null || printf 'absent')"
[[ "$WEB_STATE_AFTER" == "$WEB_STATE_BEFORE" ]] || die "$WEB_PROCESS changed during deployment"

readonly API_STABLE_STATE="$(pm2_value "$API_PROCESS" state)"
readonly WORKER_STABLE_STATE="$(pm2_value "$WORKER_PROCESS" state)"
sleep 10
wait_for_health "$PORT" "$BACKUP/health-stable.json"
[[ "$(pm2_value "$API_PROCESS" state)" == "$API_STABLE_STATE" ]] || die "$API_PROCESS changed during the stability window"
[[ "$(pm2_value "$WORKER_PROCESS" state)" == "$WORKER_STABLE_STATE" ]] || die "$WORKER_PROCESS changed during the stability window"
[[ "$(pm2_value "$WEB_PROCESS" state)" == "$WEB_STATE_BEFORE" ]] || die "$WEB_PROCESS changed during the stability window"

trap - EXIT INT TERM
printf 'deploy-ok release=%s rollback=%s stage=%s\n' "$RELEASE_ID" "$BACKUP" "$STAGE"
