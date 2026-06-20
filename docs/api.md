# API 契约

API 统一前缀：`/api`

统一响应格式见 `docs/contracts.md`。

## 健康检查

`GET /api/health`

返回：

```js
{ success: true, code: 'OK', message: 'ok', data: { ts: 0 } }
```

## 能力开关

`GET /api/capabilities`

返回：

```js
{ success: true, code: 'OK', message: 'ok', data: { aiRecognition: false } }
```

## 认证

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

## 用户

- `GET /api/users/me`
- `PUT /api/users/me`
- `DELETE /api/users/me`

## 鸟种

- `GET /api/species`
- `GET /api/species/hot`

## 观测记录

- `GET /api/observations`
- `POST /api/observations`
- `PUT /api/observations/:id`

## 媒体

- `POST /api/media/presign`

## AI 识鸟

- `POST /api/recognitions`
- `GET /api/recognitions/:id`

## 推荐流预留

- `GET /api/posts/recommend?page=1&size=20`
- `GET /api/posts/:id`

推荐流前端应通过 mapper 转换为视图模型，不直接绑定后端原始字段。
