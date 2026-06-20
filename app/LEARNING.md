# Birdora 边做边学路线图

基于 2026-06 全网调研（25 来源、三票对抗验证）+ 项目现状分析。学习者背景：Python/AI，首个小程序项目。

## 总路线

```
现在（前端打磨期）          下一阶段（接后端）            上线前
├─ uni-app 组件/布局深化     ├─ FastAPI + PyJWT 鉴权      ├─ ICP 备案域名（提前办！）
├─ 设计 token 体系化         ├─ wx.login → code2session   ├─ HTTPS 证书
└─ 微信官方设计规范对齐      └─ 图片上传（uni.uploadFile） └─ 类目审核
```

## 一、小程序前端（正在练）

- **底层认知**：uni-app 编译产物就是官方四件套 JSON/WXML/WXSS/JS。调试 `unpackage/dist` 看到的就是这套结构。官方框架文档：https://developers.weixin.qq.com/miniprogram/dev/framework/
- **技术栈确认**：uni-app 41.5k star（2026-06 实测），Vue 系第一且活跃维护，选型没押错。
- **核心实战资源（强推）**：小兔鲜儿电商项目 [Megasu/uniapp-shop-vue3-ts](https://github.com/Megasu/uniapp-shop-vue3-ts) + B 站黑马免费 108 集（BV1Bp4y1379L）。同栈（uni-app + Vue3 + Pinia），覆盖微信登录、API 接入、完整表单流。注意：它教"消费 API"，不教"搭后端"。
- **工程化参照**：[oyjt/uniapp-vue3-template](https://github.com/oyjt/uniapp-vue3-template)（2026-06 仍活跃）。重点抄三样：luch-request 请求封装、Token 无感刷新（401 拦截 + 队列重放）、`needLogin` 页面级登录拦截——正好是 Birdora 接后端要的三件套。

## 二、UI/UX 设计

- **字号规范**：微信官方设计指南字号档位 22/17/15/14/12pt（大标题/页面标题/分组标题/二级表述/时间标注）。Birdora 待办：把现在散落的 rpx 字号收敛成这套 token，写进 uni.scss。
- **官方样式参考**：WeUI（Tencent/weui-wxss，v2.6.26）有 rpx 版本，按钮/弹窗/toast 等直接参考。
- **组件选型优先级**（uni-app 官方）：内置组件 > uni-ui > 插件市场。坑：dcloudio/uni-ui 仓库默认分支已切到 uni-app x 专用的新版，普通 Vue 3 项目要看 master 分支经典版文档。
- **已证伪**：网传"设计指南五大原则（友好礼貌等）"表述未通过验证，引用规范以字号等可查条目为准。
- **缺口**：任务流/信息架构类 UX 系统资源本轮没找到可靠的，暂以"设计稿驱动 + 迭代反馈"现状继续。

## 三、后端搭建（Python 背景的主场）

- **路线确认**：自建后端是微信官方支持路线（与云开发并列），`/sns/jscode2session` 就是为自建服务器准备的。推荐 **FastAPI**，弃云开发（锁腾讯、不符合本地/开源偏好）。
- **鉴权配方**（FastAPI 官方教程 2026 现行版，三票全过）：
  - JWT：`pip install pyjwt`（旧教程的 python-jose 已淘汰）
  - 密码哈希：`pip install "pwdlib[argon2]"`（passlib+bcrypt 已降级）
  - HS256 + `openssl rand -hex 32` 生成 SECRET_KEY + 30 分钟过期
  - 教程：https://fastapi.tiangolo.com/zh/tutorial/security/oauth2-jwt/
- **微信登录闭环**（必须后端参与，前端独立完不成）：
  `uni.login()` 拿 code → 发给 FastAPI → 服务端持 AppSecret 调 code2Session 换 openid → 绑定用户表 → 签发 JWT 返回。官方明令：session_key 不得下发到小程序。
- **已证伪**："onLaunch 一进入就静默登录是最佳实践"——不成立，登录时机按业务触发设计（比如点发布/点我的时再登录）。
- **本地开发**：Windows 本地 FastAPI 完全可行，开发者工具勾选"不校验合法域名"即可联调。

## 四、上线硬约束（提前办）

- 请求域名只支持 https/wss 且必须 ICP 备案；新备案域名约 24h 后才能配进小程序后台。备案本身耗时数周，**想上线就要提前启动**。
- 个人主体小程序有类目限制，具体政策本轮未验证，立项上线前单独查。

## 五、图片上传两个已验证的坑

1. `uni.chooseFile` 微信端不可用（官方兼容表标 x）。选图用 `uni.chooseImage`/`uni.chooseMedia`（另一会话已用 chooseImage，正确）。
2. `uni.uploadFile` 必须传 `file.path` 字符串（wxfile:// 开头），传整个文件对象会报错。微信端 tempFiles 只有 path/size，没有 name。

## 六、结合 Birdora 的阶段任务

| 阶段 | Birdora 任务 | 学习收获 |
|---|---|---|
| 1（现在） | 继续按设计稿打磨页面；字号收敛成 token 写进 uni.scss | 布局/组件/设计系统 |
| 2 | 抄 oyjt 模板给 Birdora 加 request 封装层（先指向 mock） | 请求封装、拦截器 |
| 3 | FastAPI 本地起服务：复盘记录 CRUD（把 reviewAssets.js 的字段变成表结构） | FastAPI + SQLite/Postgres |
| 4 | wx.login + code2session + JWT 打通真实登录 | 鉴权全链路 |
| 5 | 图片上传：uni.uploadFile → FastAPI 存本地磁盘（首项目够用，后续再换 MinIO/COS） | 文件上传 |
| 6 | 备案 + HTTPS + 部署上线 | 运维交付 |

## 未决问题（后续单独调研）

- 图片服务端存储选型：本地磁盘 vs MinIO vs 直传 COS（首项目建议先本地磁盘）
- wx.login + FastAPI 完整对接缺现成同栈开源参考，需自行拼装（官方教程 + 登录文档）
- 个人主体类目限制与备案流程现行政策
