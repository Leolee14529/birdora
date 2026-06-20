# 前后端契约

本文件记录前后端共享的稳定约定，不放运行时代码，避免前端和后端构建耦合。

## 统一响应格式

成功：

```js
{ success: true, code: 'OK', message: 'ok', data: {} }
```

失败：

```js
{ success: false, code: 'ERROR_CODE', message: '用户可理解的错误信息', data: null }
```

## 前端依赖边界

前端只能依赖公开 API 契约，不直接依赖后端数据库表、Prisma 字段或 service 内部实现。

## 后端兼容边界

后端字段变化时，应保持公开接口兼容；确实需要变更时，先更新 `docs/api.md` 和前端 mapper / service。
