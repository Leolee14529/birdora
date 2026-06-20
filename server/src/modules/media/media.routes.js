import { Router } from 'express'
import * as controller from './media.controller.js'
import { authRequired } from '../../middlewares/auth.js'
import multer from 'multer'

const router = Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 }
})

// 头像用于小程序 <image>，无法附带 Authorization；仅允许读取已绑定头像的媒体。
router.get('/:id/avatar', controller.avatar)
router.get('/public/:publicId', controller.publicContent)
router.use(authRequired)
router.post('/upload', upload.single('file'), controller.upload)
router.post('/presign', controller.presign)
router.post('/', controller.create)

export default router
