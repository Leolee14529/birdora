# 本地微信登录说明

## 使用场景

线上 SSH 暂不可用时，Birdora 开发版可在当前电脑完成登录联调。小程序仍调用 `wx.login`，但本地服务端不会请求微信 `code2Session`，而是使用固定的本地开发身份创建或读取测试账号。

这不是微信真实身份认证，不能用于体验版、正式版或线上数据。

## 当前本地授权

- 小程序 `develop` API：`http://127.0.0.1:3000/api`
- 微信开发者工具合法域名检查：关闭
- 服务端监听：`127.0.0.1:3000`
- 本地登录开关：`LOCAL_WECHAT_LOGIN_ENABLED=true`
- 本地数据库：PostgreSQL `127.0.0.1:5433/birdora`
- `trial`、`release` API：仍为 HTTPS 线上地址

真实 `WX_APPSECRET` 不需要写入本地，也绝不能提交到 Git。

## 启动顺序

在 `server` 目录执行：

```powershell
.\scripts\start-pg.ps1
npx prisma migrate deploy
npm run dev
```

然后在 HBuilderX 重新运行到微信开发者工具，点击“微信登录”。成功后客户端仍会用返回的 JWT 请求 `/api/auth/me` 校验登录态。

## 安全边界

本地登录只有同时满足以下条件才会启用：

1. `NODE_ENV=development`
2. `LOCAL_WECHAT_LOGIN_ENABLED=true`
3. `HOST` 为 `127.0.0.1`、`localhost` 或 `::1`

若尝试在生产环境或 `0.0.0.0` 等网络地址启用，服务端会拒绝启动。接口仍保留输入校验、频率限制、数据库账号隔离和 JWT 回验。

## 恢复真实微信登录

SSH 恢复后：

1. 将开发版 API 切回 HTTPS 地址。
2. 将 `LOCAL_WECHAT_LOGIN_ENABLED` 设为 `false`。
3. 在线上服务端安全注入 `WX_APPID`、`WX_APPSECRET`，不要写入仓库。
4. 重启服务，并用一次真实 `wx.login` code 验证 `/api/auth/wx-login` 和 `/api/auth/me`。
