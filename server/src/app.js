import express from 'express'
import cors from 'cors'
import { notFound, errorHandler } from './middlewares/error.js'
import authRoutes from './modules/auth/auth.routes.js'
import userRoutes from './modules/user/user.routes.js'
import speciesRoutes from './modules/species/species.routes.js'
import observationRoutes from './modules/observation/observation.routes.js'
import reviewTaskRoutes from './modules/observation/reviewTask.routes.js'
import mediaRoutes from './modules/media/media.routes.js'
import recognitionRoutes from './modules/recognition/recognition.routes.js'
import config from './config/index.js'
import { AppError } from './utils/appError.js'

export function createApp() {
  const app = express()

  if (config.trustProxy) app.set('trust proxy', config.trustProxy)
  app.use(cors())
  app.use(express.json())

  // 只记录请求元数据，不记录请求体，避免邮箱、生日、地区等个人信息进入日志。
  app.use((req, res, next) => {
    const start = Date.now()
    res.on('finish', () => {
      const ms = Date.now() - start
      const t = new Date().toTimeString().slice(0, 8)
      console.log(`[${t}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`)
    })
    next()
  })

  // 健康检查
  app.get('/api/health', (req, res) => {
    res.json({ code: 0, message: 'ok', data: { ts: Date.now(), version: config.appVersion } })
  })
  app.get('/api/capabilities', (req, res) => {
    res.json({ code: 0, message: 'ok', data: { aiRecognition: config.ai.enabled } })
  })

  // staged 离线 reconcile 的第二道保险；真正的不变量仍要求运维停掉
  // 所有旧版/在途 writer，不能把此静态配置当作停机证明。
  app.use('/api', (req, res, next) => {
    if (config.maintenanceMode) return next(new AppError('系统维护中，请稍后重试', 503))
    next()
  })

  // 业务路由
  app.use('/api/auth', authRoutes)
  app.use('/api/users', userRoutes)
  app.use('/api/species', speciesRoutes)
  app.use('/api/observations', observationRoutes)
  app.use('/api/review-tasks', reviewTaskRoutes)
  app.use('/api/media', mediaRoutes)
  app.use('/api/recognitions', recognitionRoutes)

  app.use(notFound)
  app.use(errorHandler)

  return app
}

export default createApp
