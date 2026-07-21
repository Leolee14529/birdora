# Birdora 小程序总开发与交付文档

更新时间：2026-07-22（Asia/Shanghai）

源码候选版本：小程序 `1.2.0`、服务端 `1.1.1`

功能冻结基线：`cc1d3c8`

工作分支：`codex/wechat-login-delivery-20260721`

产品定位：私人观鸟工具，不是社区或社交平台

## 1. 当前结论

本地源码、前端合约测试、后端单元/安全测试、HBuilderX 构建和微信开发者工具 CLI 预览已经通过；Dock、“我的”、私人日记、手写日记和私有媒体链路已经进入已提交代码。

完整“端到端实际交付”尚未达到。小程序 `1.2.0` 未上传，集成后的服务端未部署，真实微信登录、登录态日记/图片/识鸟业务冒烟、生产数据副本兼容验证以及真实 PostgreSQL + MinIO 故障验证均未完成。用户已明确把微信登录和 SSH 操作延期到另一台可登录服务器的电脑，因此本文件不得把源码完成写成线上完成。

## 2. 权威开发路径与环境

| 项目 | 权威值 |
| --- | --- |
| Git 仓库 | `C:\Users\Administrator\Documents\逸轩_开发\miniprogram\birdora` |
| 小程序源码 | `C:\Users\Administrator\Documents\逸轩_开发\miniprogram\birdora\app` |
| 服务端源码 | `C:\Users\Administrator\Documents\逸轩_开发\miniprogram\birdora\server` |
| 微信开发者工具导入目录 | `C:\Users\Administrator\Documents\逸轩_开发\miniprogram\birdora\app\unpackage\dist\dev\mp-weixin` |
| HBuilderX CLI | `F:\Desktop\HBuilderX\cli.exe`，实测 `5.07.2026041006` |
| 微信开发者工具 CLI | `F:\Desktop\微信web开发者工具\cli.bat` |
| Node / npm | `v25.2.1` / `11.6.2` |
| 小程序 AppID | `wx4a30249137bfa8dc` |
| 后端冻结 worktree | `F:\CodexTemp\birdora-nonlogin-backend-20260722`，`db851fdb...` |
| 稳定回滚 worktree | `F:\CodexTemp\birdora-rollback-1.1.1-20260721`，`3a38801` |

`app/HANDOFF.md` 中如出现 `G:/birdora-app`、`G:/birdora-server` 或 `G:/HBuilderX`，只能视为历史记录，不能作为本轮命令路径。

## 3. 产品目标与不可突破边界

主任务链固定为：

```text
看见鸟 → 从照片识别 → 核对候选 → 写入私人日记 → 查百科与回顾
```

允许的用户生成内容只服务于本人记录：照片、标题、鸟种、日期时间、地点名称和笔记。所有私人业务接口要求 JWT，并由服务端按 `userId` 校验所有权。

不得提供或重新引入：

- 公开动态、推荐帖子、社区广场或公开个人主页；
- 关注、粉丝、点赞、评论、转发、私信和社交通知；
- 面向其他用户的公开发布入口；
- 未经事实来源支持的鸟类知识或错配鸟种图片。

数据库中的历史 `Post`、`Favorite`、`Message` 模型暂时保留以兼容旧库结构，但当前小程序无入口，服务端也未注册相应公开路由。删除历史表属于独立生产迁移，必须在生产数据副本验证后另行处理。

## 4. 可测量验收标准与结果

| 验收项 | 标准 | 当前结果 |
| --- | --- | --- |
| 路径与工作保护 | 只修改权威仓库；保留用户 dirty work、stash 和 bundle | 通过 |
| 非社交信息架构 | 四个主入口，无社区/消息/公开发布路由 | 通过 |
| Dock | 近白、较矮、选中态横向矩形、本地图标、保留安全区 | 通过源码、测试和已取得 GUI 证据 |
| “我的” | 与首页同一视觉系统，4 个私人入口，无社交统计 | 通过源码、测试和访客 GUI |
| 日记入口 | 登录态顶部同时保留“写日记”和“从照片识鸟” | 通过源码和合约测试；登录态 GUI 未验证 |
| 私人双列日记 | 图片优先双列节奏，无作者/点赞/评论/分享 | 通过源码和合约测试；有数据 GUI 未验证 |
| 手写日记 | 最多 9 图，字段完整，媒体原子绑定 Observation | 本地实现与单测通过；线上写入未验证 |
| 私有媒体 | JWT、owner 校验、服务端解码重编码、不可公开枚举 | 本地实现与安全测试通过；生产仍是旧行为 |
| 本地测试 | App 与 Server 全量测试均通过 | 通过：App `84/84`；Server `169/169` |
| 构建与预览 | HBuilderX 编译与官方 CLI preview 成功 | 通过 |
| GUI 五主流程 | 无 runtime exception，关键路由可达 | 拆分通过；最终整轮被 DevTools 灰屏/超时阻塞 |
| 生产公开接口 | 健康、能力、百科可用，私人接口匿名拒绝 | 通过匿名只读冒烟 |
| 生产登录与写业务 | 微信登录、上传、识别、确认、日记增删改查 | 未执行；用户延期 SSH/登录 |
| 生产部署与回滚 | 同时点备份、隔离验证、切换、真实冒烟 | 未执行 |

因此：本地非登录 UI 和代码验收达到目标；整个端到端生产验收未达到。

## 5. 根因与修改范围

### 5.1 UI 根因

- 网站视觉若直接复制到小程序，会忽略微信胶囊区、安全区、页面路由和资源限制；旧实现也混用了页面内 Dock 与过高留白。
- 旧 Dock 内容区过高，选中态接近椭圆，和参考图的紧凑底栏、矩形选中块不一致。
- “我的”沿用旧彩色图标和不同层级，且入口组织混入了与私人任务无关的语义。
- 原“探索/发现”承担了记录入口；移除社交后，手写记录入口也随之消失。

### 5.2 数据与安全根因

- 旧媒体链路允许客户端拿预签名 PUT，服务端不能在落库前可靠限制真实解码格式、像素和内容。
- 历史媒体读取路径存在公开/可枚举语义，不满足私人日记和本人头像要求。
- 上传、账号注销、对象存储失败和清理任务之间存在迟到写入、对象引用冲突及误报删除完成的风险。

### 5.3 已修改范围

- 重建四入口自绘 Dock，并统一所有主入口切换逻辑；
- 细化首页、识鸟、日记和“我的”的森林绿/暖金/玻璃卡片视觉；
- 将复盘入口归入登录态日记，把“我的”收敛为 4 个私人入口；
- 新增手写日记页、顶部双入口和双列私人记录流；
- 增加私有媒体组件和受控本地临时文件加载；
- 将上传改为鉴权 multipart，经服务端严格解码、限制并重编码；
- 加固 Observation 原子绑定、识别队列、账号注销、对象清理、并发和超时；
- 补齐合约、安全、竞态、清理、资源许可及页面体积测试。

## 6. 网站视觉到小程序的迁移原则

迁移品牌配色、编辑式信息层级、自然图片、卡片质感和“看见—识别—记住”的叙事；不迁移网站框架、DOM、hover、桌面导航和社交语义。

顶部“写日记”采用日记产品常见的显式快速创建模式，参考了 [Day One 官方创建日记指南](https://dayoneapp.com/guides/getting-started-with-day-one/creating-entries/)；下方信息流按用户指定采用小红书式双列、图片优先和高低卡片节奏，但删除作者、头像、关注、点赞、评论、转发和公开发布。这里的“小红书式”只描述视觉编排，不代表社区功能。

参考图中的图标轮廓以本地 SVG 和可审计许可资源重建。当前没有运行图像相似度或像素级基准测试，因此只声明结构、尺寸和视觉语言对齐，不声明经过测量的“像素级 1:1”。

## 7. 信息架构、路由与 Dock

`pages.json` 注册 7 个主包页面、18 个分包页面，共 25 页；不存在原生 `tabBar`。

四个主入口：

| 入口 | 路由 | 数据边界 |
| --- | --- | --- |
| 首页 | `pages/home/index` | 公开内容 |
| 识鸟 | `pages/recognition/index` | 访客门禁，登录后上传 |
| 日记 | `pages/diary/index` | 登录且仅本人 |
| 我的 | `pages/profile/index` | 访客门禁，登录后本人资料 |

`subpackages/recognition/index` 仅保留为旧深链兼容壳。四个主入口通过统一辅助函数 `redirectTo`，不是 `switchTab`。

Dock 固定规格：

- 背景 `rgba(255,255,252,.98)`；
- 内容区高 `76rpx`，系统安全区另计；
- 选中块 `128rpx × 64rpx`，圆角 `18rpx`，为横向长方形；
- 首页、识鸟、日记、我的各有本地普通态/选中态 SVG；
- 不提供“社区”入口，其位置和轮廓映射为“我的”。

## 8. 私人日记设计与实现

### 8.1 顶部快捷入口

登录态日记顶部保留两个同层级操作：

- `写日记`：进入 `subpackages/diary/create`；
- `从照片识鸟`：进入 `pages/recognition/index`。

界面明确显示“仅自己可见”。访客只显示登录门禁，不提前请求私人数据。

### 8.2 手写日记

支持最多 9 张照片，以及标题、百科鸟种、日期、时间、地点名称和笔记。图片先以 `purpose=diary-draft` 上传；保存时由 `POST /api/observations` 接收去重后的 `mediaIds`，在同一数据库事务内检查 user、purpose、状态、过期时间和绑定状态，再创建 `source=manual` 的 Observation 并一次性绑定媒体。任一图片不符合条件时整单回滚。

### 8.3 双列私人记录流

- 按日期分组；
- 图片优先，两列按估算卡片高度分配；
- 展示鸟种、确认状态、学名、笔记摘要、时间和地点；
- 无可靠图片时使用自有中性剪影；
- 不展示作者、头像、点赞、评论、关注、分享、粉丝或公开主页。

复盘管理从登录态日记进入，不再占用“我的”的一级菜单。

## 9. “我的”与统一视觉系统

“我的”使用与首页一致的森林绿、暖金、近白背景、玻璃卡片和英文 kicker。访客不显示虚构身份，登录后本人头像通过私有媒体组件携带 JWT 下载。

仅保留 4 个入口：

1. 观鸟成就；
2. 观鸟日记；
3. 个人信息；
4. 账号与安全。

菜单使用同一 Phosphor Regular 本地 SVG 家族，长昵称/ID 单行省略，底部留出 Dock 与安全区。没有关注、粉丝、点赞、公开主页或社区统计。

## 10. 前端实现与数据边界

- uni-app Vue 3 选项式 API；页面负责状态和组装，`components/` 负责纯 UI，`common/` 负责接口与视图模型适配。
- `common/request.js` 统一生产 HTTPS API、JWT、401 和响应解包。
- `PrivateMediaImage` 只允许仓库本地资产或经当前账号 JWT 下载的后端私有媒体；任意第三方远程 URL 被拒绝。
- 百科列表支持分页、搜索竞态防护和中文字段适配；仅对已核验的本地鸟图做映射，否则使用中性剪影。
- 设备和迁徙地图在能力不可用时显示诚实说明，不使用假数据制造已连接或已定位状态。
- 所有小程序 Vue、JS、CSS、JSON 源文件控制在 300 行以内，防止页面继续膨胀为不可维护中心页。

## 11. 服务端 API、安全和生命周期

### 11.1 正式媒体契约

- `POST /api/media/upload`：鉴权 multipart 上传；只允许单个 `purpose` 文本字段和单个 `file`。
- 单图最大 10MB、最大 1200 万解码像素，仅接收真实 JPEG/PNG/WebP，并统一重编码为 JPEG。
- 每进程最多并发处理 3 张、每用户最多 1 张；断开连接不会提前释放仍在运行的 Sharp/MinIO slot。
- `GET /api/media/content/:publicId`：JWT + owner 校验的正式读取路径。
- `GET /api/media/public/:publicId`：只作为同样要求 JWT/owner 的兼容别名。
- `POST /api/media/presign`、`POST /api/media`：退役接口，固定返回 `410 Gone`。
- `GET /api/media/:id/avatar`：历史可枚举头像路径，固定返回 `410 Gone`。

### 11.2 一致性和清理

- 上传使用持久化 `upload-staged` 指针、MinIO PUT、条件激活三段式；该 marker 是 writer fence，普通 cleanup 永不删除。
- 删除按对象引用和 owner 检查；跨账号重复 `objectKey` 无法证明归属时 fail closed。
- cleanup 使用 PostgreSQL session advisory lock、有限批次、公平轮转和 `Promise.allSettled`，网络请求有硬超时。
- 账号删除先撤销身份并写入 `account-delete-pending`，对象擦除交给持久任务；默认 `MINIO_ERASURE_VERIFIED=false`，不会误报已彻底删除。
- 识别入队、重试、worker 读取和 stale 回收均有所有权、用途、尺寸、状态、队列和次数限制。

本次已提交后端没有 Prisma schema 或 migration 变更。生产部署前仍必须使用生产数据副本验证历史数据关系与查询计划，不能只在空库验收。

## 12. 本地测试、构建与 GUI 实测

### 12.1 自动测试与静态检查

最近一次已提交基线验证：

- App：`84/84` 合约测试通过；
- Server：20 个测试文件、`169/169` 测试通过；
- Server：69 个受跟踪 JS 文件 `node --check` 通过；
- Prisma schema：`prisma validate` 通过；
- 生产依赖：`npm audit --omit=dev` 为 0 vulnerabilities；
- `git diff --check` 通过；
- 未显式授权的数据库 E2E 正确 fail closed。

上述前后端全量验证在干净 detached worktree 的 `3f813858...` 上执行；其后的提交只修订 API/视觉验收/交付文档，`app/` 与 `server/` 受跟踪内容未变化。

真实 PostgreSQL + MinIO E2E 不属于上述 169 个单元/安全测试，当前电脑 MinIO 未运行，数据库专用测试凭据也未验证，故不得混写成已经通过。

### 12.2 构建与预览

HBuilderX 构建命令已成功：

```powershell
F:\Desktop\HBuilderX\cli.exe launch mp-weixin --project C:\Users\Administrator\Documents\逸轩_开发\miniprogram\birdora\app --compile true --continue-on-error false
```

微信开发者工具官方 CLI preview 已成功，AppID 正确；包体总计 1,663,528 bytes，主包 788,772 bytes。

### 12.3 GUI 证据边界

`.tmp/gui-check/20260722-diary-masonry-final/report.json` 中首页、百科、访客日记、访客“我的”分别通过，0 exception、0 console event；整份报告因自动化连接在识鸟前超时而为 `ok:false`。`.tmp/gui-check/20260722-diary-masonry-final/recognition-retry/report.json` 单独验证访客识鸟通过。

后续最终复验遇到微信开发者工具 NW.js 灰屏，即使清理进程并重启仍无法建立 GUI 自动化连接。该问题归类为本机 IDE 会话阻塞，不能据此把最终 HEAD 宣称为五路由整轮 GUI 通过。登录态顶部入口、有数据双列流、私有媒体和手写提交缺有效生产 JWT，只有源码/合约证据。

## 13. 生产接口匿名只读冒烟

2026-07-22 05:58（Asia/Shanghai）实测：

| 请求 | 结果 |
| --- | --- |
| `GET /api/health` | 200 |
| `GET /api/capabilities` | 200，`aiRecognition=true` |
| `GET /api/species/hot` | 200，10 项 |
| 搜索“翠鸟” | 200，3 项：斑头大翠鸟、普通翠鸟、三趾翠鸟 |
| 未认证 `/api/observations` | 401 |
| 未认证 `/api/review-tasks` | 401 |
| 未认证 `/api/media/content/<不存在ID>` | 401 |
| `/api/media/public/<不存在ID>` | 404，仍是旧生产行为 |
| `/api/media/2147483647/avatar` | 404，仍是旧生产行为 |
| `/api/species/494/photo` | 404，接口不存在 |
| 根路径 `/health` | Nginx 404；正确路径是 `/api/health` |

公开读取可用且匿名私人接口被拒绝，但 404 的旧媒体行为证明最终后端尚未部署。生产没有暴露可查询 commit/version 的端点，不能猜测精确运行版本。

## 14. 分支、提交、部署与运行状态

- 当前分支：`codex/wechat-login-delivery-20260721`；
- 远端对比基线：`origin/codex/wechat-login-delivery-20260721` 的 `9fbf6f9`；
- 小程序候选：`1.2.0`，尚未上传、审核或发布；
- 服务端包版本：`1.1.1`，集成安全后端尚未部署；
- 本机已有开发服务曾因 Prisma DLL 被运行中 Node 进程占用，停止该本机进程后 `npm ci` 与 Prisma Client 生成成功；这不是生产故障；
- 生产实际使用 systemd 还是 PM2、部署目录是 `/root/birdora-server` 还是 `/opt/birdora-server`，尚未通过 SSH 核实。

## 15. 备份与回滚

已验证的源码保护点：

- `C:\Users\Administrator\Documents\逸轩_开发\backups\birdora\20260721-pre-1.2.0\birdora-pre-1.2.0.bundle`；
- `C:\Users\Administrator\Documents\逸轩_开发\backups\birdora\20260722-0622-pre-backend-merge\birdora-pre-backend-merge.bundle`；
- `C:\Users\Administrator\Documents\逸轩_开发\backups\birdora\20260722-0715-final-delivery\birdora-final-delivery.bundle`（最终分支、完整历史和 stash）；
- 具名 stash：`cdd7478362470ee0316b237b5ddc176d9a4ac690`，保存延期登录与 SpeciesPhoto 候选；
- 稳定回滚 worktree：`F:\CodexTemp\birdora-rollback-1.1.1-20260721`，提交 `3a38801`。

小程序回滚构建命令已核对：

```powershell
F:\Desktop\HBuilderX\cli.exe launch mp-weixin --project F:\CodexTemp\birdora-rollback-1.1.1-20260721\app --compile true --continue-on-error false
```

以下回滚上传命令只核对过语法，未执行；只有 `1.2.0` 已上传且冒烟失败时才运行：

```powershell
F:\Desktop\微信web开发者工具\cli.bat upload --project F:\CodexTemp\birdora-rollback-1.1.1-20260721\app\unpackage\dist\dev\mp-weixin -v 1.2.1 -d "回滚到稳定提交 3a38801"
```

本轮未触碰生产，因此没有本轮生产 `.env`、运行目录、PostgreSQL 或 MinIO 备份。未来部署必须按以下顺序执行：

1. 核实真实部署路径、进程管理器、运行 commit 和低权限部署账号；
2. 同时点备份 `.env`、运行源码、PostgreSQL dump、MinIO bucket/versions 和进程配置，并校验备份可读；
3. 将数据库备份恢复到隔离副本，执行兼容 SQL 和真实数据量 `EXPLAIN ANALYZE`；
4. 在隔离 PostgreSQL + MinIO 上执行双连接和故障注入 E2E；
5. 停止全部 writer/旧 cleanup，旋转旧对象存储凭据，完成 staged reconcile 和对象库存核对；
6. 部署、健康检查、微信登录、上传、识别、确认写日记、读取和删除真实冒烟；
7. 保留原运行目录和同时点数据备份，确认稳定后再结束维护窗口。

后端只能回滚到继续保护 durable `upload-staged` marker 的版本。若目标旧版本会把该 marker 当普通过期数据删除，必须保持所有 API writer 和 cleanup 停止，不能直接回退。

## 16. 隔离候选与排除项

主工作区仍保留两组用户候选改动，但它们不进入本次正式交付提交：

- `LOCAL_WECHAT_LOGIN_ENABLED` 本地回环登录候选及说明；
- `SpeciesPhoto` schema、迁移、离线导入器、图片 API 和部署说明。

这些改动同时保存在具名 stash 和 bundle 中。最终验证必须从干净提交构建，生产部署不得复制当前 dirty 工作目录。SpeciesPhoto 必须先在生产数据副本验证迁移兼容性、完成图片版权清单并在真实 MinIO 环境验收，才能另行交付。

## 17. 尚未完成事项、负责人和阻塞

| 事项 | 状态 | 负责人 | 阻塞原因 |
| --- | --- | --- | --- |
| 真实微信登录、`/auth/me`、生产 JWT | 未执行 | 用户 / 服务器管理员 | 用户明确延期到可 SSH 的电脑 |
| 集成后端部署、日志和进程健康 | 未执行 | 服务器管理员 | 当前电脑不具备已确认的生产 SSH 操作条件 |
| 生产数据副本兼容与 `EXPLAIN ANALYZE` | 未执行 | DBA / 运维 | 尚未取得同时点生产副本 |
| MinIO versioning、对象锁、重复键、孤儿对象审计 | 未执行 | 运维 | 需要生产对象存储权限 |
| 登录态日记新增/编辑/删除/私有图片真机冒烟 | 未执行 | 测试 / 小程序管理员 | 缺有效生产 JWT 与测试账号 |
| AI 相册上传、推理、确认写日记全链路 | 未执行 | AI / 测试 | 同上，且需真实模型服务 |
| 小程序 `1.2.0` 上传、审核、发布 | 未执行 | 小程序管理员 | 以上生产门禁未完成 |
| 第三方栅格图片授权证据 | 未完成 | 内容 / 版权负责人 | 缺作品页、作者和许可文件 |
| 隐私协议真实联系方式 | 未完成 | 运营 / 法务 | 当前仍为 `contact@example.com` |
| SpeciesPhoto 候选 | 本次排除 | 后端 / 内容负责人 | 未在生产数据副本和真实 MinIO 验证 |

最终判断：不得对外宣称本版本已经完整上线；可以准确表述为“本地源码、测试、构建和匿名线上只读检查完成，生产部署与真实登录业务验收待 SSH 交付阶段完成”。
