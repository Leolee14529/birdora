# Birdora 后端

## AI 识鸟（V1）

AI 识鸟由 Node API、识别 worker 和 `ai-service/` Python ONNX 服务组成。模型文件不进入 Git；完成许可证审核后放入 `ai-service/models/`，按 `ai-service/README.md` 启动服务。

部署顺序：

```powershell
npm install
npx prisma migrate deploy
npm run ai:map-species -- ai-service/models/bird_info.json
# 确认 Python GET /health 返回 ready=true 后再开启
# AI_RECOGNITION_ENABLED=true
npm run worker:recognition
```

临时识别图片通过 `npm run cleanup:recognition` 清理，生产环境使用 `deploy/` 中的 PM2、systemd、Nginx 和 cron 示例。

观鸟小程序 Birdora 的后端 API（Express 5 + Prisma 6 + PostgreSQL + MinIO + JWT）。

## 当前状态（v1.1.1，2026-07-22）

第 1 期竖切完成：鸟种字典、账密 + 微信登录、用户资料、观测/复盘 CRUD 和受校验的 multipart 媒体上传。v1.1.1 将微信 code2Session 拆为独立网关，并补齐超时、限流、生产配置校验和 JWT 回验。鸟种字典已导入 1386 种。

## 本地开发

SSH 暂不可用时的本地微信登录步骤与安全边界见 [`../docs/LOCAL_WECHAT_LOGIN.md`](../docs/LOCAL_WECHAT_LOGIN.md)。

### 1. 启动数据库（便携版 PostgreSQL，端口 5433）

```powershell
./scripts/start-pg.ps1     # 启动
./scripts/stop-pg.ps1      # 停止
```

> 便携版 PG 装在 `F:\Desktop\pg17`，库 `birdora`，账号 `postgres/postgres`，端口 5433（系统 5432 已被占用，故用 5433）。

### 2. 启动服务

```powershell
npm run dev    # 开发（node --watch 热重载）
npm start      # 生产
```

服务地址：http://localhost:3000 ，健康检查 `GET /api/health`。

### 3. MinIO 图片存储

头像、识鸟上传和私人日记图片依赖 MinIO。后端启动时会尝试创建 bucket；如果日志出现 `MinIO 未就绪（图片上传暂不可用）`，说明 MinIO 服务、端口或密钥还没有连通。

本机 Windows 开发不默认依赖 Docker。可使用 Windows 版 `minio.exe` 启动本地对象存储，并让 `.env` 保持以下形态：

```env
MINIO_ENDPOINT="localhost"
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_BUCKET="birdora"
MINIO_REQUEST_TIMEOUT_MS=60000
```

脚本入口：

```powershell
./scripts/start-minio.ps1   # 启动，默认读取 server\.env 中的 MINIO_ACCESS_KEY / MINIO_SECRET_KEY
./scripts/stop-minio.ps1    # 停止
```

如果项目所在磁盘空间不足，可把数据目录放到大盘：

```powershell
./scripts/start-minio.ps1 -DataDir F:\birdora-minio-data
```

如果脚本提示找不到 `minio.exe`，下载 Windows 版 MinIO 后放到 `server/bin/minio.exe`，或在当前 PowerShell 设置 `MINIO_EXE` 为完整路径。

本地前端走 `127.0.0.1:3000` 时，私人图片和本人头像都由后端 `/api/media/content/:publicId` 代理。该接口需要 JWT，并在数据库查询中校验媒体属于当前用户；旧路径 `/api/media/public/:publicId` 只作为需要相同鉴权的兼容别名。资料序列化器仅在头像为本人已绑定、未过期、经过服务端 JPEG 重编码的 `avatar` 时返回该随机 `publicId` 路径。可枚举的历史 `/api/media/:id/avatar` 固定返回 `410 Gone`，不再公开真人头像；小程序必须通过可附带 JWT 的私有媒体组件读取。

### 私人手动日记图片

手动日记图片采用草稿后原子绑定的两步流程，不允许客户端直接指定 `observationId`：

1. 以鉴权 multipart 请求 `POST /api/media/upload`，字段 `purpose=diary-draft`、文件字段 `file`。单图最多 10MB、解码像素最多 1200 万，仅接受 JPG、PNG、WebP；服务端会真实解码并统一重编码为 JPEG。multipart 只允许一个文本字段和一个文件 part；每个进程最多同时处理 3 张、每个用户最多 1 张，客户端断开后 slot 仍持续到 Sharp/MinIO Promise 结束。单账号现存媒体上限 500 条/2GB，配额检查和 staged 创建在 user 行锁内完成。草稿归当前用户所有，24 小时后过期。
2. `POST /api/observations` 在原有日记字段外传 `mediaIds`（去重后最多 9 个）。服务端在同一数据库事务内校验所有媒体均为当前用户的、未过期、未绑定的 `diary-draft`，创建 `source=manual` 的私人日记并一次性绑定；任何一张不符合时整单回滚。

日记响应中的 `mediaAssets[].contentUrl`、`url` 和兼容字段 `publicUrl` 都是稳定的后端路径，不是会过期的 MinIO 预签名 GET URL。客户端读取时必须携带 `Authorization: Bearer <jwt>`。删除日记会先在事务中把媒体标为待删除并移除日记，再清理对象和媒体行；对象存储临时失败时保留待删除媒体行，`npm run cleanup:recognition` 会安全重试过期/待删除媒体清理。

上传采用持久化 `upload-staged` 指针 → MinIO PUT → 条件激活的两阶段流程，MinIO 网络请求通过底层 `ClientRequest.destroy()` 设置覆盖响应体的硬超时（默认 60 秒并禁用 SDK 额外重试）。`upload-staged` 是 writer fencing marker，`expiresAt` 固定为 `null`：普通 cron、账号 sweep 和通用 purge 不论 marker 多老都不能删除或改写它；激活必须同时匹配 `id/userId/objectKey/purpose` 并在 user 行锁下确认账号仍有效。这样进程即使在创建 marker 后被无限暂停，恢复后的迟到 PUT 仍有数据库指针，注销 tombstone 也会阻止激活。代价是失败上传会永久占用 500 条/2GB 配额并可能让匿名账号 tombstone 长期保留，必须走下方停机 reconcile。下载使用 `stream.pipeline` 收口源流错误和客户端中断。

普通 cleanup 进程先取得 PostgreSQL session advisory job lock；同一轮媒体最多 20 个、账号最多 5 个且每账号最多 5 个对象，两条分支并行启动并用 `Promise.allSettled` 等待全部真正结束后才释放全局锁。墙钟预算只阻止开始下一项，因此整轮上界是 deadline 再加一个 MinIO 单请求硬超时，不是严格的 deadline。失败 claim 会把数据库时间生成的重试点推后 5 分钟，并按 `expiresAt NULLS FIRST, id` 排序，避免永久失败的低 ID 饿死后续对象；账号在耗时 sweep 前用独立已提交的数据库时间 touch 轮转。每轮还输出 staged 数量和最老创建时间告警，不会静默吃满配额。

历史接口可能留下重复 `objectKey`。删除时先在短 advisory-lock 事务内检查引用：同 owner 的非最后引用只删当前行；跨 owner 重复键归属不可证明，运行时直接 fail closed 并保留指针；仅最后引用改为唯一 `object-delete-claimed` 后提交，再在事务外删 MinIO 对象并用短事务删行，避免误删共享对象或在数据库事务内等待 60 秒网络超时。

### 头像安全链路与兼容降级

头像也必须调用鉴权 multipart `POST /api/media/upload`，传 `purpose=avatar-draft` 和文件字段 `file`；成功后再将返回的媒体 ID 传给 `PUT /api/users/me`。服务端仅能原子绑定本人、未过期、未绑定、已解码并重编码为 JPEG 的 `avatar-draft`。本人资料中的 `avatarUrl` 是 `/api/media/content/:publicId`，读取时仍需 JWT；不存在公开头像读取接口。

旧 `POST /api/media/presign` 与 `POST /api/media` 路由仅保留为 `410 Gone` 升级提示，不再生成 PUT 预签名或登记直传对象。历史 `general` 媒体不会被直接升格为公开头像；因未连接生产数据副本进行内容级别验证，旧头像安全降级为不可读，用户需通过新链路重新上传。本次加固没有 Prisma schema 变更，不需要数据库迁移；若以后要批量恢复历史头像，必须先在生产数据副本上解码、重编码并验证完整性。

### 账号删除与持久化清理

删除账号的 HTTP 请求只在数据库事务内撤销登录身份、清除个人资料/业务关联并写入 `account-delete-pending`，不串行等待最多 500 次对象存储请求；对象 I/O 由有全局锁和预算的 cron 完成。所有 `upload-staged` 永久保留，任何一个都会阻止匿名用户物理删除。`MINIO_ERASURE_VERIFIED=false`（默认）时，cron 也会保留全部账号媒体指针，因为开启或曾开启 versioning 的 bucket 中 `removeObject` 可能只产生 delete marker。只有运维完成版本/库存审计后显式设置为 `true`，且没有 staged、跨 owner 冲突或其他媒体行时，cron 才能物理删除匿名用户。接口固定返回 `deletionAccepted=true`、`deleted=false`、`storageErasureComplete=false`，将后续状态交给持久任务；不会在请求内误报彻底擦除。

### AI worker 与队列安全

识别入队和手动重试都在 PostgreSQL 事务级 advisory lock 内原子检查全局队列；同一用户的频率检查在 user 行锁内执行。手动重试次数单调增加，总上限为 2，不再重置；路由另有用户级窗口限流。worker 会回收超过“MinIO 60 秒 + AI 30 秒 + 30 秒宽限”的 stale `processing`：只自动重排一次，再次超时转失败。

worker 在读取 MinIO 前重新校验 task/media owner、状态、用途、过期时间、JPEG 元数据和安全对象键；实际流读取硬限制 10MB，不信任历史 `size`。AI HTTP 的 30 秒 AbortController 覆盖响应体读取，JSON 上限 256KB，候选最多 10 个，并严格校验 `classIndex` 与 `confidence`。

### 隔离中的 SpeciesPhoto 候选（不得随本版本部署）

当前工作区另行保留了鸟种照片 schema、迁移、离线导入器和 `/api/species/:id/photo` 候选实现，完整操作说明见 [`../docs/SPECIES_PHOTO_DEPLOYMENT.md`](../docs/SPECIES_PHOTO_DEPLOYMENT.md)。该候选尚未在生产数据副本或真实 PostgreSQL + MinIO 环境验证，未进入本次正式提交；生产部署时必须从干净提交构建，不能把这些未提交文件一并复制到服务器。

### 4. 微信登录配置

本地或线上微信登录都需要在后端 `.env` 填写真实小程序配置：

```env
WX_APPID="wx4a30249137bfa8dc"
WX_APPSECRET="不要提交到 GitHub 的真实密钥"
```

接口自检方法：`POST /api/auth/wx-login` 传空 JSON 时应返回“缺少 code”。真实登录使用小程序 `wx.login` 生成的一次性 code，成功数据保持为 `{ token, user }`；再将 token 放入 `Authorization: Bearer <token>` 请求 `GET /api/auth/me` 验证登录态。服务端不会将微信上游错误详情或 AppSecret 返回给客户端。

### 5. 跑测试

```powershell
npm test
```

默认测试不会连接数据库。数据库端到端测试只允许通过回环地址连接隔离的测试库副本，并要求库名和最小权限角色包含 `test`、`e2e` 或 `ci` 独立标识。专用角色只能获得现有测试表/序列所需的 DML 权限，不能是超级用户，不能复制、绕过行级安全、创建角色/数据库/schema/数据库对象，不能拥有 `public` 对象，也不能继承上述高权限角色。首次运行前，由测试库管理员为该副本设置一个环境专属的数据库注释哨兵（示例值必须换成当前环境自己的随机标识）：

```sql
COMMENT ON DATABASE birdora_e2e IS 'birdora-e2e:local-copy-20260722-a1b2c3d4';
```

随后同时显式确认开关、精确库名、专用角色和哨兵：

```powershell
$env:BIRDORA_E2E_ALLOW_DB='true'
$env:BIRDORA_E2E_DB_NAME='birdora_e2e'
$env:BIRDORA_E2E_DB_USER='birdora_e2e'
$env:BIRDORA_E2E_DB_SENTINEL='local-copy-20260722-a1b2c3d4'
$env:DATABASE_URL='postgresql://birdora_e2e:密码@127.0.0.1:5432/birdora_e2e'
npm run test:e2e
```

`DATABASE_URL` 不允许查询参数或片段，避免 `host`、`hostaddr`、`schema` 等参数绕过已校验目标；远端副本需先用受控隧道映射到回环地址。脚本会先校验配置，再只连接数据库读取当前库名、角色、`public` schema、服务器地址、端口、角色权限和数据库注释；全部与预期一致后才加载应用并允许清理/写入。E2E 会在开始前和结束后清理其两个 `.invalid` 固定测试账号，逐项复核无残留后才断开连接。禁止为生产库设置测试哨兵，禁止使用生产角色，禁止直接或经隧道指向生产数据库。

### 6. 上线前生产数据副本只读审计（强制门禁）

本次安全加固没有 Prisma schema 或 migration 变更，但历史数据关系会影响头像、日记删除和识别任务的兼容行为。切换生产版本前必须先备份生产 PostgreSQL 与 MinIO，再把同一时间点的数据库备份恢复到访问受限的临时副本；只使用只读账号执行下列 SQL，记录副本时间点、代码 commit、每项计数和识别 stale 阈值。不要在生产库直接试跑 E2E，不要对副本执行自动修复，也不要在报告中粘贴对象键、用户资料或连接串。

```sql
BEGIN TRANSACTION READ ONLY;

SELECT 'media_observation_owner_mismatch' AS check_name, COUNT(*) AS violation_count
FROM media_assets AS m
JOIN observations AS o ON o.id = m.observation_id
WHERE m.user_id <> o.user_id
UNION ALL
SELECT 'media_post_owner_mismatch', COUNT(*)
FROM media_assets AS m
JOIN posts AS p ON p.id = m.post_id
WHERE m.user_id <> p.user_id
UNION ALL
SELECT 'review_observation_owner_mismatch', COUNT(*)
FROM review_tasks AS r
JOIN observations AS o ON o.id = r.observation_id
WHERE r.user_id <> o.user_id
UNION ALL
SELECT 'recognition_media_owner_mismatch', COUNT(*)
FROM recognition_tasks AS r
JOIN media_assets AS m ON m.id = r.media_id
WHERE r.user_id <> m.user_id
UNION ALL
SELECT 'recognition_observation_owner_mismatch', COUNT(*)
FROM recognition_tasks AS r
JOIN observations AS o ON o.id = r.observation_id
WHERE r.user_id <> o.user_id
UNION ALL
SELECT 'duplicate_object_key_groups', COUNT(*)
FROM (
  SELECT object_key
  FROM media_assets
  GROUP BY object_key
  HAVING COUNT(*) > 1
) AS duplicate_keys
UNION ALL
SELECT 'cross_owner_duplicate_object_keys', COUNT(*)
FROM (
  SELECT object_key
  FROM media_assets
  GROUP BY object_key
  HAVING MIN(user_id) <> MAX(user_id)
) AS cross_owner_duplicate_keys;

-- 默认 MINIO_REQUEST_TIMEOUT_MS=60000 时，worker stale 阈值为 120 秒；
-- 若线上值不同，把下方 120 改为 MINIO_REQUEST_TIMEOUT_MS / 1000 + 60。
SELECT COUNT(*) AS unsafe_active_recognition_tasks
FROM recognition_tasks AS r
LEFT JOIN media_assets AS m ON m.id = r.media_id
WHERE r.status IN ('pending', 'processing')
  AND (
    r.expires_at <= CURRENT_TIMESTAMP
    OR m.id IS NULL
    OR m.user_id <> r.user_id
    OR m.type <> 'image'
    OR m.mime_type <> 'image/jpeg'
    OR m.size IS NULL OR m.size <= 0 OR m.size > 10485760
    OR m.purpose NOT IN ('recognition', 'recognition-task')
    OR m.expires_at IS NULL OR m.expires_at <= CURRENT_TIMESTAMP
    OR m.observation_id IS NOT NULL OR m.post_id IS NOT NULL
    OR m.object_key !~* ('^' || r.user_id::text || '/recognition/[^\r\n]+[.]jpg$')
    OR (r.status = 'processing' AND (
      r.started_at IS NULL
      OR r.started_at < CURRENT_TIMESTAMP - INTERVAL '120 seconds'
    ))
  );

SELECT
  COUNT(*) AS staged_count,
  MIN(created_at) AS oldest_staged_created_at
FROM media_assets
WHERE purpose = 'upload-staged';

ROLLBACK;
```

前五项 owner mismatch、`cross_owner_duplicate_object_keys` 和 `unsafe_active_recognition_tasks` 必须为 0 才能打开 AI worker 并切流；否则保留备份和当前版本，先制定经复核的数据修复方案。`duplicate_object_key_groups` 只有在全部引用属于同一 owner 时才允许非 0，仍必须记录计数并保持对象存储备份，禁止直接去重或删除。`staged_count` 可以非 0，但会阻止相关账号完成擦除并占用配额，必须进入下方停机 reconcile；副本审计无法替代上线后的鉴权接口冒烟与清理任务日志检查。

当前 schema 没有 `media_assets(user_id)`、`media_assets(object_key)` 或 cleanup 组合索引。上线前还必须在生产副本以真实数量级执行以下只读计划检查，并保存 `actual time`、rows、Buffers；任一查询出现不可接受的全表扫描、超过 100ms，或在并发压测中占用 user 行锁/连接池，就必须先设计索引迁移，在生产副本验证建索引锁影响与回滚后再部署。本次提交没有偷偷加入未经副本验证的 migration。

```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT COUNT(*), COALESCE(SUM(size), 0)
FROM media_assets WHERE user_id = 1;

EXPLAIN (ANALYZE, BUFFERS) SELECT id, user_id
FROM media_assets WHERE object_key = 'production-copy-probe-key' LIMIT 2;

EXPLAIN (ANALYZE, BUFFERS) SELECT id
FROM media_assets
WHERE observation_id IS NULL AND post_id IS NULL
  AND purpose IN ('expiry-delete-pending', 'observation-delete-pending',
                  'avatar-delete-pending', 'object-delete-claimed')
ORDER BY expires_at ASC NULLS FIRST, id ASC
LIMIT 20;
```

### 7. staged marker 停机对账（破坏性、默认 dry-run）

普通 cron 永远不能清理 `upload-staged`。专用 `npm run reconcile:staged` 只能在经过备份的维护窗口运行，且整个 dry-run、execute 和二次库存核对期间所有 API writer 都必须保持停止；`BIRDORA_MAINTENANCE_MODE=true` 只会让这版新代码拒绝健康检查和能力检查以外的业务请求，不能证明旧版本、已在途请求或其他主机已经停写。

严格顺序如下：

1. 备份 PostgreSQL、MinIO 全对象/全部 versions、现有 `.env` 和当前部署 commit，准备并检查回滚命令。
2. 停掉所有 API writer 和旧 cleanup，确认进程、负载均衡目标与上传连接归零；不得先启动使用新凭据的 API。
3. 旋转 MinIO 写凭据并撤销旧凭据；等待“客户端 `MINIO_REQUEST_TIMEOUT_MS`、反向代理请求上界、MinIO 服务端请求上界”三者最大值再继续。
4. 审计 bucket 当前及历史 versioning，清除/确认所有相关 versions；在生产数据副本确认 cross-owner duplicate 为 0。只有此时才设置 `MINIO_ERASURE_VERIFIED=true`。任何 bucket、versioning、credentials 或部署拓扑变化都会使该断言失效，必须立即改回 `false` 并重新审计。
5. 保持 `NODE_ENV=production`、`BIRDORA_MAINTENANCE_MODE=true`，先不设置 execute token 运行 `npm run reconcile:staged`，记录 dry-run 数量与最老时间。
6. 经人工复核后，同时设置 `BIRDORA_STAGED_RECONCILE_OFFLINE=all-api-writers-offline-old-credentials-revoked-and-request-bound-waited` 与 `BIRDORA_STAGED_RECONCILE_EXECUTE=execute-reviewed-staged-reconcile`，小批量反复执行。完成条件不是单看 `remaining=0`，而是 `failed=0`、`staged=0`、`pendingClaimed=0`，并对数据库指针、MinIO 对象和全部 versions 做二次库存核对。
7. 核对通过后再用新凭据启动 API，关闭 maintenance，执行鉴权上传/读取/删除冒烟。回滚只能回到保留 durable staged marker 的安全版本，禁止恢复旧的自动回收 writer。

## 线上配置要点

- 这台电脑不要直接 SSH 线上服务器；线上部署和环境变量修改由另一台 Mac 完成。
- 微信公众平台需配置 `https://api.birdai-glasses.com` 为 request 合法域名；如小程序直接使用上传/下载接口，也配置 uploadFile/downloadFile 合法域名。
- 线上服务器 `.env` 至少需要配置 `WX_APPID`、`WX_APPSECRET`、`DATABASE_URL`、`JWT_SECRET`、`MINIO_ENDPOINT`、`MINIO_ACCESS_KEY`、`MINIO_SECRET_KEY`、`MINIO_BUCKET`；可用 `MINIO_REQUEST_TIMEOUT_MS` 调整对象存储硬超时。`MINIO_ERASURE_VERIFIED` 默认必须为 `false`，只在上述审计窗口后开启。
- 生产启动会拒绝缺失、公开默认值或占位的 `DATABASE_URL`、`JWT_SECRET`、`WX_APPID`、`WX_APPSECRET`、`MINIO_ACCESS_KEY`、`MINIO_SECRET_KEY`；`JWT_SECRET` 需使用至少 32 字符的随机值，MinIO secret 至少 16 字符。
- API、识别 worker 和过期清理三个独立入口都会先执行同一生产配置校验；启动失败日志只记录异常名和错误码，不回显连接串或密钥。
- Nginx 反向代理时建议设置 `TRUST_PROXY=loopback`（生产默认值），并传递 `X-Forwarded-For`，以便 `/api/auth/wx-login` 的客户端限流正确生效。可用 `WX_CODE_TIMEOUT_MS`、`AUTH_RATE_LIMIT_WINDOW_MS`、`AUTH_RATE_LIMIT_MAX` 调整超时和限流。
- 线上 `MINIO_ENDPOINT` 建议使用服务器内网地址或本机地址；小程序侧不要暴露 MinIO 内网地址，私人媒体访问统一走需要 JWT 的后端 `/api/media/content/:publicId`。
- 修改线上 `.env` 后重启 `birdora-api`。如果使用 systemd，可参考 `deploy/birdora-api.service`；如果使用 PM2，可参考 `deploy/ecosystem.config.cjs`。

### 数据库相关

```powershell
npm run prisma:migrate    # 改完 schema 后建迁移
npm run prisma:seed       # 重新导入鸟种数据
npx prisma studio         # 可视化看库
```

## 接口一览

| 模块 | 端点 |
|---|---|
| 健康 | `GET /api/health` |
| 认证 | `POST /api/auth/register` `POST /api/auth/login` `POST /api/auth/wx-login` `GET /api/auth/me` |
| 用户 | `GET /api/users/me` `PUT /api/users/me` `GET /api/users/me/stats` |
| 鸟种 | `GET /api/species` `GET /api/species/hot` `GET /api/species/:id` `GET /api/species/:id/photo` |
| 观测 | `GET/POST /api/observations` `GET/PUT/DELETE /api/observations/:id` |
| 待办 | `GET/POST /api/review-tasks` `PUT /api/review-tasks/:id` |
| 媒体 | `POST /api/media/upload` `POST /api/media/presign`（旧客户端兼容，固定 410）`POST /api/media`（旧客户端兼容，固定 410）`GET /api/media/content/:publicId`（本人鉴权）`GET /api/media/public/:publicId`（鉴权兼容别名）`GET /api/media/:id/avatar`（历史可枚举路径，固定 410） |
| AI 识鸟 | `POST /api/recognitions` `GET /api/recognitions/:id` `POST /api/recognitions/:id/confirm` `POST /api/recognitions/:id/retry` |

统一返回 `{ code, message, data }`，鉴权头 `Authorization: Bearer <jwt>`。

## 目录结构

```
src/
  app.js              路由装配
  server.js           启动入口
  config/             读 .env
  db/                 prisma.js / minio.js 客户端
  integrations/       第三方网关（如 WeChat code2Session）
  middlewares/        auth.js(JWT) / error.js(统一错误) / rateLimit.js
  modules/<模块>/     *.routes.js / *.controller.js / *.service.js
  utils/              appError.js / password.js / jwt.js
prisma/
  schema.prisma       数据模型
  seed.js             鸟种导入
```

## 待办

- [ ] 本地 MinIO 需启动并与 `.env` 端口、密钥一致，图片上传才可用。
- [ ] 线上微信登录需在服务器 `.env` 填 `WX_APPID` / `WX_APPSECRET` 并重启后端。
- [ ] 部署：服务器 SSH 通后用 pm2 部署（见设计文档）
- [ ] 发布线上小程序前，将前端 API profile 从 `local` 切回 `production`。
