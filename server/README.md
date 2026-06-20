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

## 当前状态（2026-06-14）

第 1 期竖切完成：鸟种字典、账密 + 微信登录、用户资料、观测/复盘 CRUD、媒体上传预签名。E2E 测试 15 绿。鸟种字典已导入 1386 种。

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

### 3. 跑测试

```powershell
npm test
```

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
| 媒体 | `POST /api/media/presign` `POST /api/media` |

统一返回 `{ code, message, data }`，鉴权头 `Authorization: Bearer <jwt>`。

## 目录结构

```
src/
  app.js              路由装配
  server.js           启动入口
  config/             读 .env
  db/                 prisma.js / minio.js 客户端
  middlewares/        auth.js(JWT) / error.js(统一错误)
  modules/<模块>/     *.routes.js / *.controller.js / *.service.js
  utils/              appError.js / password.js / jwt.js
prisma/
  schema.prisma       11 张表
  seed.js             鸟种导入
```

## 待办

- [ ] MinIO 本地未装（图片上传功能需要，服务可正常起，上传暂不可用）
- [ ] 微信登录需在 `.env` 填 `WX_APPSECRET`
- [ ] 部署：服务器 SSH 通后用 pm2 部署（见设计文档）
- [ ] 前端 `common/` 数据层切到本后端 API
