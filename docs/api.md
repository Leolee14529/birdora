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
- `POST /api/observations`
- `GET /api/observations/:id`
- `PUT /api/observations/:id`
- `DELETE /api/observations/:id`

## 复盘任务

- `GET /api/review-tasks`
- `POST /api/review-tasks`
- `PUT /api/review-tasks/:id`

## 媒体

- `POST /api/media/presign`
- `POST /api/media`
- `POST /api/media/upload`
- `GET /api/media/public/:publicId`
- `GET /api/media/:id/avatar`

## AI 识鸟

- `POST /api/recognitions`
- `GET /api/recognitions/:id`
- `POST /api/recognitions/:id/confirm`
- `POST /api/recognitions/:id/retry`

## 产品边界

当前小程序不注册帖子、推荐流、关注、点赞、评论、私信或公开发布接口。鸟种百科是公开只读数据；观测记录作为私人日记，必须鉴权并按用户隔离。
