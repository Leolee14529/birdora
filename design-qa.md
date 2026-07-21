# Dock 视觉验收

状态：Dock 专项通过；整次端到端交付仍受真实登录、生产部署和最新 GUI 会话阻塞

日期：2026-07-21

范围：底部 Dock 的结构、图标、选中态、高度、安全区和四个导航入口。

## 验收基准

- 参考图：用户提供的 Birdora AI 识别结果页与修改前开发者工具截图。
- 目标设备：微信开发者工具 iPhone 12/13，WeChatLib 3.15.3。
- 产品边界：保持“首页 / 识鸟 / 日记 / 我的”，不得引入“社区”路由或社交功能。

## 实际结果

| 检查项 | 结果 |
|---|---|
| Dock 背景 | 使用更白的 `rgba(255, 255, 252, 0.98)`，保留轻微顶部边界与弱阴影 |
| 图标 | 采用 Phosphor Regular 的 house、bird、notebook、users-three；激活/未激活颜色分别输出独立资源 |
| 选中态 | `128rpx × 64rpx` 横向圆角长方形，`18rpx` 圆角，不再使用纵向椭圆 |
| Dock 高度 | 内容区由旧版 `112rpx` 压缩至 `76rpx`；同宽截图可见高度由 155px 降至 121px，约减少 22% |
| 安全区 | 继续使用 `env(safe-area-inset-bottom)`，未裁掉 iPhone Home Indicator 区域 |
| 导航完整性 | 首页、识鸟、日记、我的共 4 项；每个页面只有 1 个选中态 |
| 无社交边界 | 没有社区、消息、关注、点赞、评论或公开发布入口 |
| 交互 | 首页→识鸟、首页→日记、首页→我的、我的→首页均在开发者工具中实际点击通过 |

## 证据

- 视觉真值：`C:\Users\ADMINI~1\AppData\Local\Temp\codex-clipboard-b726b2ea-6893-4bee-a955-4b3d52c8b49b.png`（853×1844，识鸟选中态）。
- 最终识鸟页截图：`.tmp/gui-check/20260721-dock-final/recognition-compact-final.png`
- 修改前/修改后同屏对比：`.tmp/gui-check/20260721-dock-final/dock-comparison-final.png`
- 证据目录属于本地忽略目录，不进入发布包；源代码、测试和参数记录进入 Git。

## 同状态视觉对照

- 对照 viewport：参考图按比例归一到实现截图的 320×693；两者都是识鸟选中态，并保留 iPhone 底部安全区。
- 全屏证据：只用于核对设备纵横比、Dock 贴底关系和安全区，不比较登录门禁与识别结果正文，因为两张图的业务状态不同。
- 聚焦证据：对照两图最底部 Dock，并同时查看 `dock-comparison-final.png`；字体层级、四等分布局、森林绿激活色、灰色未激活态和真实线性图标一致。
- 参考图原本是纵向圆形/胶囊选中态；用户随后明确要求改成正方形或长方形并降低 Dock 高度，因此最终的 `128rpx × 64rpx` 横向矩形和 `76rpx` 内容区属于已确认的意图变更，不是设计漂移。
- 参考图的“社区”按产品边界替换为“我的”；轮廓、位置和状态层级保留，但不接入社区能力。

## 设计 QA 发现

未发现 Dock 范围内仍需修复的 P0/P1/P2。字体、间距、颜色、图标质量和四项文案均已逐项检查；图标为本地 Phosphor SVG，不使用 emoji、文本字形或 CSS 假图标。参考图的正文鸟图和识别结果不属于本次 Dock 专项，未用访客页进行错误的一致性判断。

比较历史：初版选中态为纵向椭圆且内容区 `112rpx`；修复为横向矩形、内容区 `76rpx` 后重新截图，对照未再发现 Dock 范围的 P0/P1/P2。

## 已知非阻塞项

- 微信开发者工具仍输出项目既有的 `wx.getSystemInfoSync` 废弃提示及本地自动化 `timeout` 日志；本次 Dock DOM、路由和渲染均已独立验证，这些日志不是 Dock 修改引入。
- 识鸟访客页保持登录拦截，未伪造识别结果数据。

## 2026-07-22 补充验证边界

- `.tmp/gui-check/20260722-diary-masonry-final/report.json` 中首页、百科、访客日记和访客“我的”逐项通过，0 exception、0 console event；主报告在进入识鸟前因 automator timeout 结束，因此整体 `ok=false`。
- `.tmp/gui-check/20260722-diary-masonry-final/recognition-retry/report.json` 单独验证访客识鸟页并跳转登录页，通过且 0 exception、0 console event。
- 最新源码已通过 HBuilderX 编译和微信开发者工具 CLI preview；随后 GUI 自动化因 DevTools 只显示空白 NW.js 窗口而无法重新连接，归类为宿主 IDE 会话阻塞，不能据此宣称最终 HEAD 五路由全量通过。
- 顶部“写日记”和有数据的双列私人流目前由源码合约测试覆盖，尚缺有效生产 JWT 下的登录态真机/GUI 截图。

final result: passed
