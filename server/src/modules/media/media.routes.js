import { Router } from 'express'
import * as controller from './media.controller.js'
import { authRequired } from '../../middlewares/auth.js'
import multer from 'multer'
import { AppError } from '../../utils/appError.js'

const router = Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 }
})

function uploadSingleImage(req, res, next) {
  upload.single('file')(req, res, (error) => {
    if (!error) return next()
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError('图片不能超过 10MB', 413))
    }
    if (error instanceof multer.MulterError) return next(new AppError('图片上传格式不正确', 400))
    return next(error)
  })
}

// 头像用于小程序 <image>，无法附带 Authorization；仅允许读取已绑定头像的媒体。
router.get('/:id/avatar', controller.avatar)
router.use(authRequired)
// `/public` 是旧客户端兼容别名；两条路径现在都要求 JWT 并校验 owner。
router.get('/content/:publicId', controller.privateContent)
router.get('/public/:publicId', controller.privateContent)
router.post('/upload', uploadSingleImage, controller.upload)
router.post('/presign', controller.presign)
router.post('/', controller.create)

export default router
