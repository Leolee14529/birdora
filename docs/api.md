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

## 推荐流预留

- `GET /api/posts/recommend?page=1&size=20`
- `GET /api/posts/:id`

推荐流前端应通过 mapper 转换为视图模型，不直接绑定后端原始字段。
