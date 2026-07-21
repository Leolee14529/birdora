import { Router } from 'express'
import * as controller from './media.controller.js'
import { authRequired } from '../../middlewares/auth.js'
import multer from 'multer'
import { AppError } from '../../utils/appError.js'
import { createRateLimit } from '../../middlewares/rateLimit.js'
import { createConcurrencyLimit } from '../../middlewares/concurrencyLimit.js'

const router = Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 1,
    fieldSize: 64,
    fieldNameSize: 64,
    // busboy 在 parts === limit 时即触发错误，因此 3 才表示允许恰好 2 个 part。
    parts: 3,
    headerPairs: 50
  }
})
const mediaUploadConcurrencyLimit = createConcurrencyLimit({
  globalMax: 3,
  perKeyMax: 1,
  keyGenerator: (req) => `user:${req.userId}`
})
const mediaUploadRateLimit = createRateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  keyGenerator: (req) => `user:${req.userId}`
})

export function handleUploadParseResult(req, error, next) {
  if (req.isConcurrencyRequestCanceled?.() || req.aborted === true) {
    req.releaseConcurrencySlot?.()
    return
  }
  if (!error) return next()
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return next(new AppError('图片不能超过 10MB', 413))
  }
  if (error instanceof multer.MulterError) return next(new AppError('图片上传格式不正确', 400))
  return next(error)
}

function uploadSingleImage(req, res, next) {
  upload.single('file')(req, res, (error) => {
    // 防御未来 Multer/中间件时序变化：已断开的请求不能在 slot 释放后
    // 继续进入 Sharp/MinIO 重活。
    handleUploadParseResult(req, error, next)
  })
}

// 历史数字 ID 头像路径可枚举，且产品没有公开用户主页；固定退役，不读取存储。
router.get('/:id/avatar', (req, res, next) => next(new AppError('头像读取路径已停用', 410)))
router.use(authRequired)
// `/public` 是旧客户端兼容别名；两条路径现在都要求 JWT 并校验 owner。
router.get('/content/:publicId', controller.privateContent)
router.get('/public/:publicId', controller.privateContent)
router.post(
  '/upload',
  mediaUploadConcurrencyLimit,
  mediaUploadRateLimit,
  uploadSingleImage,
  controller.upload
)
router.post('/presign', controller.presign)
router.post('/', controller.create)

export default router
