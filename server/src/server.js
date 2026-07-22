import { createApp } from './app.js'
import config, { assertLocalWechatLoginConfig, assertProductionConfig } from './config/index.js'
import { ensureBucket } from './db/minio.js'

assertProductionConfig()
assertLocalWechatLoginConfig()

const app = createApp()

app.listen(config.port, config.host, async () => {
  console.log(`Birdora server running on http://${config.host}:${config.port}`)
  if (config.wx.localLoginEnabled) {
    console.warn('Local WeChat login is enabled for loopback development only; no real OPENID is used.')
  }
  // 确保 MinIO bucket 存在（失败不影响服务启动，仅图片上传不可用）
  try {
    await ensureBucket()
    console.log('MinIO bucket ready')
  } catch (e) {
    console.warn('MinIO 未就绪（图片上传暂不可用）:', e.message)
  }
})
