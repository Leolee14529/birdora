# Birdora 项目交接说明

> 2026-07-21 现行产品决策：Birdora 小程序是私人观鸟工具，不是社交平台。推荐流、消息中心和 `social` 分包已从路由与运行时代码移除。当前核心链路为“照片识别 → 核对鸟种 → 私人日记 → 鸟种百科”。后续接手必须先读 `../docs/MINIPROGRAM_PRODUCT_SCOPE.md`；本文后半部分关于推荐流和公开发布的历史记录仅用于追溯，不得作为当前需求恢复。

## 1. 项目路径

前端小程序：

- `C:/Users/Administrator/Documents/逸轩_开发/miniprogram/birdora/app/`

后端服务：

- `C:/Users/Administrator/Documents/逸轩_开发/miniprogram/birdora/server/`

接口域名：

- https://api.birdai-glasses.com

> 路径提示：本文后续出现的 `G:/birdora-app`、`G:/birdora-server`、`G:/HBuilderX` 和旧用户目录均为 2026-06 的历史环境记录，不是当前电脑可执行路径。当前 HBuilderX 位于 `F:/Desktop/HBuilderX/`，所有实际命令以本节和总开发文档为准。

## 2. 项目技术栈

前端：

- uni-app
- HBuilderX
- 微信开发者工具
- Vue 单文件组件
- 微信小程序发布流程

后端：

- Node.js 业务服务
- PostgreSQL
- MinIO
- 阿里云服务器
- 后续包含 AI 识鸟 Python/ONNX 服务

## 3. 当前开发目标

近期目标：

1. 稳定小程序基础页面：首页、登录、鸟种百科、识别、私人日记、我的。
2. 保证 HBuilderX 和微信开发者工具能正常运行。
3. 修复兼容性问题，避免白屏、页面找不到、合法域名错误。
4. 逐步接入 AI 识鸟功能。
5. 用户希望一边开发，一边学习小程序、App、网页开发。

## 4. 已知历史问题

曾出现过以下问题：

- 登录页提示 `request:fail url not in domain list`
- 首页进入“我的”后白屏
- 首页 AI 模块依赖 `/api/capabilities`，后端未部署时导致加载异常
- 设备页提示 `./pages/device/index.wxml not found`
- HBuilderX 提示“本项目类型无法运行到小程序模拟器”
- 微信开发者工具可能加载旧的 dist 或缓存目录

处理原则：

- 遇到白屏，优先检查页面依赖、接口失败、组件是否阻塞启动链路。
- 遇到页面找不到，优先检查 `pages.json`、编译输出、微信开发者工具导入目录。
- 遇到合法域名问题，检查微信公众平台 request/upload/downloadFile 域名配置。
- 不要一次性大改，必须小步修改、小步验证。

## 5. 当前 AI 识鸟方向

计划中的 AI 识鸟功能：

- 首页新增 AI 识鸟入口。
- V1 只支持从相册选择图片。
- 不申请相机权限。
- 不申请定位权限。
- 小程序端只负责上传图片和展示结果。
- 模型推理放在后端服务器。
- 用户确认候选鸟种后才创建观测记录。
- 未确认图片 24 小时后清理。

重要原则：

- AI 模块不能影响首页基础加载。
- 如果后端 AI 服务不可用，首页不能白屏。
- 入口可以显示“服务升级中”，但不能阻塞首页。
- 所有图片 URL 必须走 `https://api.birdai-glasses.com`，不能暴露 MinIO 内网地址或 localhost。

## 6. Agent 工作规则

每次开始工作前，Agent 必须先做三件事：

1. 阅读本文件。
2. 检查当前项目状态。
3. 用简短语言告诉用户：
   - 当前要处理的问题是什么
   - 准备检查哪些地方
   - 暂时不会大范围改动

## 7. 修改前汇报格式

在修改代码前，Agent 必须先汇报：

```md
我准备处理：XXX

我会检查：
1. XXX
2. XXX
3. XXX

预计会修改：
- 文件 A：原因
- 文件 B：原因

不会改动：
- XXX
```

## 8. 修改后汇报格式

每次修改完成后，Agent 必须汇报：

```md
已完成本轮修改。

修改内容：
1. XXX
2. XXX
3. XXX

涉及文件：
- G:/birdora-app/xxx
- G:/birdora-server/xxx

为什么这样改：
- XXX

你需要如何验证：
1. 在 HBuilderX 重新运行到微信开发者工具。
2. 微信开发者工具重新编译。
3. 进入页面 XXX。
4. 检查是否还有 XXX 报错。

如果失败，下一步看：
- XXX
```

## 9. 用户学习模式

用户不是只要结果，也希望学会开发。

Agent 需要：

- 用通俗语言解释原因。
- 不要只说技术名词。
- 每次关键修复后补一句“你可以这样理解”。
- 避免一次性输出太多复杂概念。
- 优先围绕当前项目学习，而不是讲泛泛教程。

示例：

```md
你可以这样理解：
pages.json 就像小程序的页面目录表。
如果这里登记了某个页面，但编译结果里没有生成对应 wxml，微信开发者工具就会报页面找不到。
```

## 10. 新对话接手提示

新开 Codex 对话时，用户可以直接发送：

```md
请接手 Birdora 项目。

请先阅读：
G:/birdora-app/HANDOFF.md

然后按里面的规则继续协助我开发。
当前我要处理的问题是：XXX
```

## 11. 重要约束

- 不要同时让多个 Agent 修改同一个项目。
- 不要在没有说明的情况下大范围重构。
- 不要删除用户已有代码，除非明确说明原因并获得确认。
- 修复兼容性问题时，优先保证小程序能打开、能登录、能进入首页。
- 新功能必须可降级，不能导致首页白屏。

## 12. 后续维护方式

以后每次完成一轮重要开发，都更新本文件的：

- 当前目标
- 已完成内容
- 遗留问题
- 下一步建议

这样新对话可以无缝接手，不需要重新解释几十轮历史。

## 13. 历史本机环境与编译方式（不可直接执行）

2026-06-21 已确认本机开发环境：

- HBuilderX 安装路径：`G:/HBuilderX/`
- HBuilderX CLI 路径：`G:/HBuilderX/cli.exe`
- HBuilderX CLI 版本：`5.07.2026041006`
- Node 路径：`C:/nvm4w/nodejs/node.exe`
- npm 路径：`C:/nvm4w/nodejs/npm.cmd`
- Node 版本：`v20.10.0`
- npm 版本：`10.2.3`

已处理：

- 已把 `G:/HBuilderX` 写入当前用户 PATH。
- 已新增两个转发入口：
  - `C:/Users/MEAL1/.local/bin/cli.cmd`
  - `C:/Users/MEAL1/.local/bin/cli.ps1`
- PowerShell 中 `cli` 这个短名字可能会撞到系统别名，建议优先使用 `cli.exe` 或完整路径 `G:/HBuilderX/cli.exe`。
- 已执行 `npm install`，当前项目没有第三方 npm 依赖，生成了 `package-lock.json`，npm 检查结果为 `0 vulnerabilities`。

常用编译命令：

```powershell
G:/HBuilderX/cli.exe launch mp-weixin --project G:/birdora-app --compile true --continue-on-error false
```

已验证结果：

- 以上命令可正常编译 Birdora 微信小程序。
- 最近一次验证输出：`项目 birdora-app 编译成功`。
- 前端运行日志需要在微信开发者工具控制台查看。

你可以这样理解：
HBuilderX 负责把 uni-app 项目“翻译”成微信小程序能读的文件；`npm install` 负责准备项目需要的前端包。当前 Birdora 主要依赖 HBuilderX 内置编译能力，所以 npm 没有下载额外第三方包也是正常的。

## 14. 2026-06-21 推荐流前端模块化（已于 2026-07-21 下线）

本轮已完成：

- 首页顶部左侧文案由“关注”改为“推荐”，首页默认仍停留在“发现”。
- 新增 `pages/recommend/index` 推荐流页面和 `pages/recommend/detail` 轻详情页。
- 推荐流代码集中在 `features/recommend/`，拆分为 api、model、components、pages。
- 新增 `PostViewModel` 数据适配层，页面组件不直接依赖后端原始字段。
- `GET /posts/recommend?page=1&size=20` 和 `GET /posts/:id` 已在前端预留；接口失败、未部署或返回空数据时自动使用本地 fallback 内容。
- 已通过 HBuilderX CLI 编译，输出包含 `pages/recommend/index` 和 `pages/recommend/detail`。

遗留问题：

- 后端还没有 posts 路由，推荐流当前主要依赖 fallback 内容。
- 点赞和收藏第一版只是本地视觉反馈，暂未接真实写接口。

历史建议（不再执行）：

- 在微信开发者工具中手动点击验证：首页“推荐”跳转、瀑布流展示、详情页返回。
- 后续再做 posts 后端接口、发布闭环、点赞收藏评论等社区能力。

## 15. 2026-07-21 私人观鸟产品迁移

- 首页按网站森林绿、自然图片、编辑式大标题迁移视觉，不复制 Web 组件实现。
- 主导航固定为首页、识别、日记、我的。
- 新增服务器鸟种百科列表/详情与“翠鸟”真实搜索冒烟。
- 新增仅当前账号可见的日记列表、详情、编辑和删除。
- 识别确认改为写入日记并跳转 `pages/diary/index`。
- 删除推荐、消息、公开发布和 `social` 运行时代码。
- 详细验收、发布与回滚见 `../docs/MINIPROGRAM_PRODUCT_SCOPE.md`。
