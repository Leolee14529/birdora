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

## 当前状态（v1.1.1，2026-07-21）

第 1 期竖切完成：鸟种字典、账密 + 微信登录、用户资料、观测/复盘 CRUD、媒体上传预签名。v1.1.1 将微信 code2Session 拆为独立网关，并补齐超时、限流、生产配置校验和 JWT 回验。鸟种字典已导入 1386 种。

## 本地开发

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
MINIO_PUBLIC_ENDPOINT="localhost"
MINIO_PUBLIC_PORT=9000
MINIO_PUBLIC_USE_SSL=false
MINIO_BUCKET="birdora"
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

本地前端走 `127.0.0.1:3000` 时，私人图片读取由后端 `/api/media/content/:publicId` 代理。该接口需要 JWT，并在数据库查询中校验媒体属于当前用户；旧路径 `/api/media/public/:publicId` 只作为需要相同鉴权的兼容别名。已绑定头像继续使用只公开读取已绑定头像的 `/api/media/:id/avatar`，小程序不需要直接访问 MinIO 控制台。

### 私人手动日记图片

手动日记图片采用草稿后原子绑定的两步流程，不允许客户端直接指定 `observationId`：

1. 以鉴权 multipart 请求 `POST /api/media/upload`，字段 `purpose=diary-draft`、文件字段 `file`。单图最多 10MB，仅接受 JPG、PNG、WebP；服务端会真实解码、限制像素并统一重编码为 JPEG。草稿归当前用户所有，24 小时后过期。
2. `POST /api/observations` 在原有日记字段外传 `mediaIds`（去重后最多 9 个）。服务端在同一数据库事务内校验所有媒体均为当前用户的、未过期、未绑定的 `diary-draft`，创建 `source=manual` 的私人日记并一次性绑定；任何一张不符合时整单回滚。

日记响应中的 `mediaAssets[].contentUrl`、`url` 和兼容字段 `publicUrl` 都是稳定的后端路径，不是会过期的 MinIO 预签名 GET URL。客户端读取时必须携带 `Authorization: Bearer <jwt>`。删除日记会先在事务中把媒体标为待删除并移除日记，再清理对象和媒体行；对象存储临时失败时保留待删除媒体行，`npm run cleanup:recognition` 会安全重试过期/待删除媒体清理。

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

## 线上配置要点

- 这台电脑不要直接 SSH 线上服务器；线上部署和环境变量修改由另一台 Mac 完成。
- 微信公众平台需配置 `https://api.birdai-glasses.com` 为 request 合法域名；如小程序直接使用上传/下载接口，也配置 uploadFile/downloadFile 合法域名。
- 线上服务器 `.env` 至少需要配置 `WX_APPID`、`WX_APPSECRET`、`DATABASE_URL`、`JWT_SECRET`、`MINIO_ENDPOINT`、`MINIO_ACCESS_KEY`、`MINIO_SECRET_KEY`、`MINIO_BUCKET`。
- 生产启动会拒绝缺失或占位的 `DATABASE_URL`、`JWT_SECRET`、`WX_APPID`、`WX_APPSECRET`；`JWT_SECRET` 需使用至少 32 字符的随机值。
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
| 鸟种 | `GET /api/species` `GET /api/species/hot` `GET /api/species/:id` |
| 观测 | `GET/POST /api/observations` `GET/PUT/DELETE /api/observations/:id` |
| 待办 | `GET/POST /api/review-tasks` `PUT /api/review-tasks/:id` |
| 媒体 | `POST /api/media/upload` `POST /api/media/presign` `POST /api/media` `GET /api/media/content/:publicId`（鉴权）`GET /api/media/public/:publicId`（鉴权兼容别名）`GET /api/media/:id/avatar` |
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
  schema.prisma       11 张表
  seed.js             鸟种导入
```

## 待办

- [ ] 本地 MinIO 需启动并与 `.env` 端口、密钥一致，图片上传才可用。
- [ ] 线上微信登录需在服务器 `.env` 填 `WX_APPID` / `WX_APPSECRET` 并重启后端。
- [ ] 部署：服务器 SSH 通后用 pm2 部署（见设计文档）
- [ ] 发布线上小程序前，将前端 API profile 从 `local` 切回 `production`。
