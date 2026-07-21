# 微信登录生产交接

## 固定交付版本

- 分支：`codex/wechat-login-production-20260721`
- 版本：`1.1.1`
- 小程序 AppID：`wx4a30249137bfa8dc`
- 服务端发布物：仅包含 `server/src/`，不包含 `.env`、密钥、依赖、数据库迁移或 Nginx 配置。

相对生产基线 `cb290c9`，`server/package.json` 的生产 dependencies 与 `server/prisma/` 均未变化。因此本次服务器发布不运行 `npm`，不修改数据库结构，也不触碰 Nginx、`birdora-web-auth`、锁文件或 tmpfiles 规则。

## 当前验证边界

本地自动化已经证明：

1. 微信开发者工具的真实 `wx.login` 可以获取一次性 code。
2. 同一 AppID/AppSecret 直接请求微信官方 `code2Session` 成功。
3. 当前生产 `/api/auth/wx-login` 返回 `invalid appsecret`，说明现网仍使用旧密钥；这不是 VPN、数据库或小程序 AppID 问题。

生产部署完成前，不能把微信登录标记为已交付。部署后还需要重新运行 `app/tests/wechat-auth-live-smoke.cjs`，验证 `/auth/wx-login`、`/auth/me` 和私有观测接口。

## 在可 SSH 的电脑上准备发布物

下面第一段命令适用于 Linux、macOS 或 Windows Git Bash。运行时代码固定为已审查提交 `3a38801503f3bc646fff9cb1724cf579e1e23238`；部署工具提交会在最终交付时写入 `TOOLING_COMMIT`，禁止直接从可变分支 HEAD 打包。

```bash
git clone https://github.com/Leolee14529/birdora.git
cd birdora
git fetch origin
TOOLING_COMMIT="3279c5421df1fca2e30afcf9e961d1c3ed03711a"
RUNTIME_COMMIT="3a38801503f3bc646fff9cb1724cf579e1e23238"
git switch --detach "$TOOLING_COMMIT"

ARTIFACT="birdora-server-src-1.1.1.tar.gz"

test -z "$(git status --porcelain)"
test "$(git rev-parse HEAD)" = "$TOOLING_COMMIT"
test "$(git rev-parse "${RUNTIME_COMMIT}^{commit}")" = "$RUNTIME_COMMIT"
git archive --format=tar.gz --prefix=src/ \
  --output="$ARTIFACT" "${RUNTIME_COMMIT}:server/src"
sha256sum "$ARTIFACT" >"${ARTIFACT}.sha256"

scp \
  "$ARTIFACT" \
  "${ARTIFACT}.sha256" \
  server/deploy/deploy-wechat-auth-src.sh \
  server/deploy/rollback-wechat-auth-src.sh \
  guanniao:/tmp/
```

Windows PowerShell 等价命令：

```powershell
git clone https://github.com/Leolee14529/birdora.git
Set-Location birdora
git fetch origin
$ToolingCommit = '3279c5421df1fca2e30afcf9e961d1c3ed03711a'
$RuntimeCommit = '3a38801503f3bc646fff9cb1724cf579e1e23238'
git switch --detach $ToolingCommit
if ((git rev-parse HEAD) -ne $ToolingCommit) { throw 'tooling commit mismatch' }
if ((git rev-parse "$RuntimeCommit`^{commit`}") -ne $RuntimeCommit) { throw 'runtime commit mismatch' }
if (git status --porcelain) { throw 'worktree is not clean' }

$Artifact = 'birdora-server-src-1.1.1.tar.gz'
git archive --format=tar.gz --prefix=src/ --output=$Artifact "${RuntimeCommit}:server/src"
$Hash = (Get-FileHash -LiteralPath $Artifact -Algorithm SHA256).Hash.ToLowerInvariant()
"$Hash  $Artifact" | Set-Content -LiteralPath "$Artifact.sha256" -Encoding ascii

scp $Artifact "$Artifact.sha256" `
  server/deploy/deploy-wechat-auth-src.sh `
  server/deploy/rollback-wechat-auth-src.sh `
  guanniao:/tmp/
```

不要把 AppSecret 写进命令、脚本、Git 或聊天记录。部署脚本会在服务器终端中隐藏输入。

## 在服务器上部署

```bash
cd /tmp
sha256sum -c birdora-server-src-1.1.1.tar.gz.sha256
sudo bash /tmp/deploy-wechat-auth-src.sh \
  /tmp/birdora-server-src-1.1.1.tar.gz \
  "$(awk '{print $1}' /tmp/birdora-server-src-1.1.1.tar.gz.sha256)"
```

脚本会自动：

- 从 PM2 检测 `/root/birdora-server` 或 `/opt/birdora-server`，并确认 API 与 worker 使用同一目录。
- 校验发布包 SHA-256、路径和 JavaScript 语法。
- 复制并安全更新现有 `.env` 中的 `WX_APPID`、`WX_APPSECRET`、`APP_VERSION`。
- 使用无效 code 请求微信官方接口；只有返回“code 无效”而不是“密钥无效”时才继续。
- 备份旧 `src/` 和 `.env`，原子替换新版本。
- 只 reload `birdora-api` 和 `birdora-recognition-worker`。
- 校验本机健康、版本、微信登录空 code 契约、依赖锁和 Prisma schema 未变化。
- 确认 `birdora-web-auth` 的 PID/状态/重启计数没有变化。
- 连续观察 API 与 worker 10 秒，期间健康和 PM2 PID/状态/重启计数必须稳定。
- 任一步失败时自动恢复旧 `src/` 与 `.env`，并保留失败版本。

脚本不会运行 `npm`、Prisma migration、Nginx、systemctl、服务器重启、PM2 reload-all，也不会修改数据库。

已存在的部署前备份 `/root/deploy-backups/birdora-20260721T132711Z-ccf3ac21` 此前已独立完成完整性与恢复性验证；脚本会在发布前确认该备份仍可读且非空。脚本还会把现网 `package.json`、`package-lock.json`、Prisma schema 与审查基线逐一比对，并使用独立文件锁防止并发发布；它不会修改数据库维护锁或 tmpfiles 规则。

如果脚本提示 PM2 直接覆盖了 `WX_APPID`、`WX_APPSECRET` 或 `APP_VERSION`，它会在任何修改前停止。此时应从原 PM2 ecosystem/启动配置安全更新这些变量，不要强行绕过检查。

## 部署后外部检查

```bash
curl --fail --silent --show-error \
  --write-out '\nHTTP %{http_code}\n' \
  https://api.birdai-glasses.com/api/health

curl --silent --show-error \
  --write-out '\nHTTP %{http_code}\n' \
  --request POST \
  --header 'Content-Type: application/json' \
  --data '{}' \
  https://api.birdai-glasses.com/api/auth/wx-login
```

预期健康响应版本为 `1.1.1`；空登录请求应为 HTTP 400 且消息为“缺少 code”。随后回到已经登录的微信开发者工具执行真实登录冒烟，才算完成全链路交付。

真实冒烟脚本已纳入仓库：`app/tests/wechat-auth-live-smoke.cjs`。它只输出布尔结果、HTTP 状态和脱敏错误，不输出 AppSecret、code、token、OpenID 或 session_key。运行时需通过环境变量提供开发者工具自动化端点、凭证文件和 API 地址；生产请求最长等待 15 秒。

## 回滚点

成功输出会包含精确 `rollback=/.../birdora-rollbacks/...` 路径。该目录保存部署前的 `src/`、`.env`、健康响应和不可变文件校验值。部署阶段出现故障时脚本会自动回滚；不要删除该目录，直到真实微信登录和线上回归均通过。

如果部署脚本成功，但随后真实微信登录或线上回归失败，使用成功输出中的精确路径手工回滚：

```bash
sudo bash /tmp/rollback-wechat-auth-src.sh \
  /root/birdora-rollbacks/替换为部署输出中的精确目录
```

如果 PM2 实际工作目录是 `/opt/birdora-server`，回滚目录也会位于 `/opt/birdora-rollbacks/`。回滚脚本会保留失败的新版本、只 reload API 与 worker、验证健康和不可变文件，并确认 `birdora-web-auth` 没有变化。回滚会恢复部署前的 `.env`，因此也会恢复当时的旧微信密钥。
