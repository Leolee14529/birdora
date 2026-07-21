# 架构护栏

产品级边界以 [Birdora 小程序总开发文档](MINIPROGRAM_PRODUCT_SCOPE.md) 为准。任何公开动态、关注、点赞、评论、私信、社交消息或公开发布能力均不得进入小程序路由和服务注册表。

## 前端

- `pages/`：页面组合、生命周期和页面状态。
- `components/`：可复用 UI 组件，不直接请求后端。
- `common/request.js`：统一 API 请求、JWT、环境选择和媒体 URL。
- `common/species.js`：鸟种百科接口适配。
- `common/diary.js`：私人日记接口适配和日期分组。
- `common/recognition.js`：AI 识别任务链。

网站视觉只迁移品牌语言和信息层级，不复制 Web 框架或交互。新功能必须保持组件不直接请求后端，页面只负责编排，数据适配放在 `common/`。

## 后端

后端按功能模块组织，模块内部保持：

- `routes`：路径和中间件注册。
- `controller`：请求参数和响应。
- `service`：业务逻辑。
- `repository`：数据库访问。

`config/` 统一读取环境变量，`middlewares/` 放鉴权、错误、日志等通用逻辑。

当前阶段不大规模重构旧模块。后续按功能逐步迁移。

历史数据库仍有 `Post`、`Favorite`、`Message` 兼容模型，但当前后端没有公开注册这些业务路由。未经生产数据副本验证不得直接删除历史表。
