# Birdora 项目规则

智能观鸟微信小程序（uni-app Vue 3）及已接入的 Birdora Node API。当前产品定位是鸟种百科、AI 识鸟和私人观鸟日记，禁止公开社交能力。总产品边界见 `../docs/MINIPROGRAM_PRODUCT_SCOPE.md`。

## 多会话并行规则

- 用户可能同时开多个 Claude 会话改本项目。git 提交前必须先 `git status` 检查是否有外部改动；提交一律点名自己改过的文件路径，**禁止 `git add -A` / `git add -u`**。
- 发现外部未提交改动时，将其拆成独立的"同步外部更新"提交，不与自己的功能改动混在一起。

## 协作模式（B 档：写 + 讲）

- 这是用户学习小程序开发的第一个项目。每完成一个功能改动，必须用 3-5 句话讲解：改了哪几个文件、为什么这么写、用到的 uni-app 套路叫什么。
- 一次只做一个功能点，做完提交一次 git commit，commit message 用中文描述功能。
- 用户反馈方式：模拟器截图 + Console 报错全文。收到截图/报错直接定位修复。

## 技术约束

- uni-app Vue 3，**选项式 API**（data/methods），与现有代码保持一致，不要引入 Composition API 混用。
- **零 npm 依赖**：不引入任何第三方包，全部用 uni-app 原生 API。编译依赖 HBuilderX。
- 不使用 Vuex/Pinia。页面状态用 data()，跨页持久化用 uni.setStorageSync / uni.getStorageSync。
- **永远不要改 `unpackage/` 下的任何文件**（编译产物，会被覆盖）。
- 组件化约定：页面只做组装，UI 区块拆成 `components/<模块>/` 下的组件，不要把组件逻辑塞回页面文件。
- 数据适配统一放 `common/` 下的 js 模块（参考 `common/species.js`、`common/diary.js`），不要散在页面 data() 里。组件不得直接请求后端；真实服务未接入时显示诚实的不可用状态，不用 Mock 伪造业务结果。

## 设计规范

- 主色系：`#315e4d` / `#2f6b51` / `#3e745e`（绿色系），背景 `#f7f8f7`，正文 `#111a16`，辅文本 `#8a9690`。
- 认证页用深色主题：背景 `#0c1512` / `#07100d`，配 `.dark-shell` 和 `DarkInputField`。
- 状态色：红 `#ff544d`、绿 `#2c8a5d`、橙 `#c57a22`。
- 单位用 rpx；页面边距 28/34rpx，卡片圆角 18/24rpx。
- 全局类（App.vue 已定义）：`.page-shell`、`.dark-shell`、`.primary-button`、`.secondary-button`、`.section-heading`、`.muted`。优先复用，不要重复定义。
- 所有页面 `navigationStyle: custom`，顶部用 `AppHeader` 组件。

## 编译与运行（Windows）

- HBuilderX 安装路径：`F:\Desktop\HBuilderX`
- 命令行编译微信小程序：

```powershell
F:\Desktop\HBuilderX\cli.exe launch mp-weixin --project C:\Users\Administrator\Documents\逸轩_开发\miniprogram\birdora\app --compile true --continue-on-error false
```

- 编译产物：`unpackage/dist/dev/mp-weixin/`，微信开发者工具导入该目录调试。
- 微信小程序 appid：`wx4a30249137bfa8dc`（在 project.config.json 和 manifest.json 的 mp-weixin 节点）。

## 关键路径

- 路由与分包：`pages.json`（核心任务：首页、识别、百科、私人日记、我的）
- 全局样式与公共类：`App.vue`
- 数据适配层：`common/reviewAssets.js`（私人复盘 API）、`common/diary.js`（私人日记）、`common/species.js`（鸟种百科）；迁徙地图未接入时保持明确不可用
- 交接文档：`HANDOFF.md`（历史背景），变更记录直接看 git log

## 当前待办（前端范围）

1. 为鸟种目录补充经过授权且能按物种 ID 可靠映射的图片
2. 在测试账号和真机上验证日记新增/编辑/删除完整链路
3. 在真机验证相册选择、上传、AI 推理和确认写入日记
4. 迁徙地图换成小程序原生 `<map>` 组件

禁止待办：推荐流、公开发布、关注、点赞、评论、私信或社交消息中心。
