# AI / Codex 修改规则

Codex 或其他 AI 协作者修改 Birdora 时必须遵守：

- 小步修改，小步验证。
- 修改前说明会改哪些文件、为什么改。
- 不随意重写核心架构。
- 不把 UI、请求、业务逻辑混在一个文件。
- 不直接修改 `main`。
- 不提交 `dist/`、`node_modules/`、`.env`、`uploads/`、`data/`、模型文件和本地缓存。
- 前端组件只负责 UI 和局部交互，请求进入 `services/` 或 feature 的 api 层。
- 后端按功能模块组织，模块内部保持 routes / controller / service / repository 边界。

你可以这样理解：AI 不是来“一口气重写项目”的，而是像一个谨慎的队友，每次只搬动清楚的一小块砖。
