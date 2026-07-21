# API 契约

API 统一前缀：`/api`

统一响应格式见 `docs/contracts.md`。

## 健康检查

`GET /api/health`

返回：

```js
{ code: 0, message: 'ok', data: { ts: 0 } }
```

## 能力开关

`GET /api/capabilities`

返回：

```js
{ code: 0, message: 'ok', data: { aiRecognition: false } }
```

## 认证

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/wx-login`
- `GET /api/auth/me`

## 用户

- `GET /api/users/me`
- `PUT /api/users/me`
- `GET /api/users/me/stats`
- `GET /api/users/me/achievements`
- `DELETE /api/users/me`

## 鸟种

- `GET /api/species`
- `GET /api/species/hot`
- `GET /api/species/:id`

## 观测记录

- `GET /api/observations`
- `POST /api/observations`（可携带最多 9 个本人未绑定的 `diary-draft` `mediaIds`）
- `GET /api/observations/:id`
- `PUT /api/observations/:id`
- `DELETE /api/observations/:id`

以上接口全部要求 JWT，并按当前 `userId` 校验所有权。

## 复盘任务

- `GET /api/review-tasks`
- `POST /api/review-tasks`
- `PUT /api/review-tasks/:id`

## 媒体

- `POST /api/media/upload`：正式上传入口，JWT + multipart；文件字段 `file`，用途为 `recognition`、`diary-draft` 或 `avatar-draft`
- `GET /api/media/content/:publicId`：正式私有读取入口，要求 JWT 且媒体必须属于当前用户
- `GET /api/media/public/:publicId`：旧路径兼容别名，同样要求 JWT 和 owner 校验，不是公开资源
- `POST /api/media/presign`：退役兼容路由，固定返回 `410 Gone`
- `POST /api/media`：退役兼容路由，固定返回 `410 Gone`
- `GET /api/media/:id/avatar`：历史可枚举头像路径，固定返回 `410 Gone`

服务端会真实解码上传内容，限制单图 10MB、1200 万像素，只接受 JPEG/PNG/WebP，并统一重编码为 JPEG。客户端不得把私有 URL 直接交给匿名 `<image>`，应携带当前 JWT 下载到本地临时路径后显示。

## AI 识鸟

- `POST /api/recognitions`
- `GET /api/recognitions/:id`
- `POST /api/recognitions/:id/confirm`
- `POST /api/recognitions/:id/retry`

## 产品边界

当前小程序不注册帖子、推荐流、关注、点赞、评论、私信或公开发布接口。鸟种百科是公开只读数据；观测记录作为私人日记，必须鉴权并按用户隔离。

本文件描述的是已提交候选代码契约，不代表生产已经切换。2026-07-22 匿名线上冒烟仍观察到旧媒体路径返回 404，证明新私有媒体后端尚未部署；部署状态和门禁见 `docs/MINIPROGRAM_PRODUCT_SCOPE.md`。
