# Birdora 智能观鸟小程序

面向鸟类爱好者的私人观鸟工具：服务器鸟种百科、AI 识鸟、观鸟日记、复盘和设备辅助能力。没有公开动态、推荐流、消息互动或社交发布。

- 技术栈：uni-app（Vue 3）+ HBuilderX 编译 + 微信小程序
- 当前阶段：客户端已接入登录、用户、观测和私有媒体契约；本轮后端候选尚未部署，真实微信登录与线上写入冒烟待另一台 SSH 电脑完成
- 微信 appid：`wx4a30249137bfa8dc`

## 如何运行

1. 用 HBuilderX 打开项目根目录（根目录下能直接看到 `App.vue`、`pages.json`、`manifest.json`）
2. 运行 → 运行到小程序模拟器 → 微信开发者工具
3. 或命令行编译：

```powershell
F:\Desktop\HBuilderX\cli.exe launch mp-weixin --project C:\Users\Administrator\Documents\逸轩_开发\miniprogram\birdora\app --compile true --continue-on-error false
```

编译产物在 `unpackage/dist/dev/mp-weixin/`，微信开发者工具导入该目录即可调试。

## 目录结构

```
pages/              主包页面
  auth/welcome      欢迎/登录入口
  home/index        首页：品牌入口、鸟类百科、识鸟与日记入口
  recognition/index 主识鸟页面
  diary/index       私人观鸟日记
  device/index      设备能力说明
  profile/index     个人中心
subpackages/        分包
  auth/             登录 + 注册流程（邮箱/密码/生日）
  species/          服务器鸟种百科列表与详情
  recognition/      旧识鸟深链的轻量兼容入口
  diary/            私人日记创建、详情、编辑和删除
  assets/           私人复盘管理列表与详情
  device/           设备能力说明（硬件服务未接入时不伪造状态）
  map/              迁徙地图能力说明（数据未接入时不展示演示轨迹）
components/         UI 组件（按模块分目录，页面只做组装）
common/             请求、认证、运行配置与业务数据适配
static/             图片等静态资源
```

## 数据说明

业务数据以线上 API 为准：`common/request.js` 统一处理 JWT、错误和上传；`common/auth.js` 负责 `wx.login → code2Session → JWT → /auth/me` 闭环。服务尚未接入的设备、地图能力显示真实不可用状态，不使用 Mock 冒充在线数据。

四个主入口使用页面内自绘 Dock：首页、识鸟、日记、我的。日记登录态顶部保留“写日记”和“从照片识鸟”，下面以双列、图片优先的方式呈现当前账号的私人记录；界面不包含作者流、点赞、评论、关注、分享或公开发布。

头像、日记和复盘图片不能把受保护 URL 直接交给原生 `<image>`。统一通过 `PrivateMediaImage` 携带当前 JWT 下载到本地临时路径后显示，退出或切换账号时清空缓存。

完整产品边界与交付说明见 `../docs/MINIPROGRAM_PRODUCT_SCOPE.md`。

## API 环境与微信登录

`common/apiEnvironments.json` 是唯一 API 域名源。`develop`、`trial`、`release` 均显式配置 HTTPS 服务，运行时由 `wx.getAccountInfoSync().miniProgram.envVersion` 选择，不再依赖 `127.0.0.1`。

微信 AppSecret 只能保存在服务端 `.env`，不得出现在小程序源码、编译产物或 Git 历史中。登录成功后，小程序会用服务端签发的 JWT 请求 `/auth/me` 进行二次验证。

当前电脑不执行生产 SSH 操作；用户已明确把生产 `WX_APPSECRET`、服务部署和真实登录验证留到另一台可 SSH 的电脑。在该门禁通过前，不上传或发布小程序 `1.2.0`。

## 开发约定

详见 `CLAUDE.md`（协作规则、设计规范、技术约束）。要点：

- Vue 3 选项式 API，零 npm 依赖，不用 Vuex/Pinia
- 不要手改 `unpackage/`（编译产物）
- 数据适配统一放在 `common/`；真实接口未就绪时显示明确不可用状态，不新增伪造业务数据

## 历史背景

项目最初在 macOS 上开发，2026-06 迁移到 Windows 继续。早期交接信息见 `HANDOFF.md`，之后的变更记录看 git log。
