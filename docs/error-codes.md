# 错误码

错误码统一使用字符串。

| code | 含义 |
| --- | --- |
| `OK` | 成功 |
| `AUTH_REQUIRED` | 未登录或登录已过期 |
| `FORBIDDEN` | 无权限 |
| `VALIDATION_ERROR` | 参数不合法 |
| `NOT_FOUND` | 资源不存在 |
| `CONFLICT` | 资源冲突 |
| `SERVICE_UNAVAILABLE` | 服务暂不可用 |
| `INTERNAL_ERROR` | 服务器内部错误 |

后端返回给用户的 `message` 应该可理解；内部错误细节不要直接暴露给前端。
