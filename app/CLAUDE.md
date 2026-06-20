# Birdora 项目规则

智能观鸟微信小程序（uni-app Vue 3），前端学习项目。当前阶段只做前端，后端和数据库后面再接。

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
- Mock 数据统一放 `common/` 下的 js 模块（参考 `common/reviewAssets.js` 的写法），不要散在页面 data() 里。新写功能的数据层都走这个模式，以后接后端只换这一层。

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
F:\Desktop\HBuilderX\cli.exe launch mp-weixin --project F:\Desktop\birdora-app --compile true --continue-on-error false
```

- 编译产物：`unpackage/dist/dev/mp-weixin/`，微信开发者工具导入该目录调试。
- 微信小程序 appid：`wx4a30249137bfa8dc`（在 project.config.json 和 manifest.json 的 mp-weixin 节点）。

## 关键路径

- 路由与分包：`pages.json`（主包 5 页 + 5 个分包：auth/social/assets/map/device）
- 全局样式与公共类：`App.vue`
- Mock 数据层：`common/reviewAssets.js`（复盘，含本地存储闭环）、`common/migrationMap.js`（迁徙地图）
- 交接文档：`HANDOFF.md`（历史背景），变更记录直接看 git log

## 当前待办（前端范围）

1. 把散在页面里的硬编码数据（消息、设备、鸟种）抽到 `common/` mock 模块
2. 个人中心 6 个 disabled 菜单逐个实现成真页面
3. 发布页完整闭环：选图/预览/删除/发布写入本地存储并在记录列表显示
4. 迁徙地图换成小程序原生 `<map>` 组件
