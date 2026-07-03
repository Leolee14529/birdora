# Birdora

Birdora 是一个面向观鸟记录、AI 识鸟和社区分享的小程序项目。本仓库采用 monorepo 方式管理前端和后端，目标是让代码更适合团队协作、AI 协作、组件复用和长期维护。

## 目录结构

```txt
app/       uni-app 微信小程序前端
server/    Node.js 后端服务
docs/      API 契约、架构护栏和协作规则
scripts/   上传前检查脚本
.github/   GitHub Actions 配置
```

## 前端本地启动

1. 使用 HBuilderX 打开 `app/`。
2. 确认 `server` 本地后端已启动，健康检查地址为 `http://127.0.0.1:3000/api/health`。
3. 运行到微信开发者工具。
4. 本地模拟器调试时，关闭微信开发者工具的“校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书”。
5. 人工检查：首页、推荐入口、底部导航、发布按钮、AI 识鸟入口。

当前前端暂未接入 GitHub Actions 自动构建，因为小程序编译依赖本机 HBuilderX 和微信开发者工具环境。

前端请求地址在 `app/common/request.js` 中集中配置。当前开发默认使用 `http://127.0.0.1:3000/api`；发布线上包前需切回 `production`，对应 `https://api.birdai-glasses.com/api`。真机调试不能使用 `127.0.0.1`，需要改为电脑局域网 IP，或直接使用线上 HTTPS 域名。

## 后端本地启动

建议使用 Node.js 22 LTS；最低支持 Node.js 20.19。低于此版本可能无法启动当前测试工具链。

```powershell
cd server
npm ci
npm test
npm run dev
```

真实环境变量请复制 `server/.env.example` 为 `server/.env` 后填写。真实 `.env` 不得提交。

## 环境变量

- `.env.example`：提交到仓库，给队友看需要哪些变量。
- `.env`、`.env.local`、`.env.production`：只放在本机或服务器，禁止提交。
- 示例值不可用于生产环境。

## 常见问题

- 小程序提示合法域名错误：本地模拟器调试先关闭微信开发者工具合法域名校验；线上版本检查微信公众平台 request/upload/downloadFile 域名配置。
- 本地请求提示后端不可用：确认 `server` 已启动，并且前端 API 地址仍是 `http://127.0.0.1:3000/api`。
- 真机无法访问本地服务：把前端 API 地址改成电脑局域网 IP，例如 `http://192.168.x.x:3000/api`，并确认防火墙允许访问。
- 首页白屏：优先检查页面依赖、接口失败是否阻塞启动链路。
- 微信开发者工具页面找不到：检查 `pages.json`、HBuilderX 编译输出和导入目录。
- 后端测试失败：确认是否误运行了依赖真实数据库的端到端测试。

## 协作规则

- 不直接修改 `main`。
- 新功能使用 feature 分支。
- 合并前先跑本地检查脚本。
- GitHub Secret scanning / Push protection 只是第二道防线，上传前主防线是本地扫描和人工确认。

## AI / Codex 修改规则

详见 `docs/ai-rules.md`。核心原则是小步修改、先说明文件范围、不混写 UI / 请求 / 业务逻辑、不提交生成物和密钥。

## 版权说明

本仓库目前仅用于课程、作品集和学习展示。暂未授予开源许可证；未经作者明确许可，不得将代码、设计资源或项目内容用于商业用途、再分发或衍生项目。
