import { Router } from 'express'
import { authRequired } from '../../middlewares/auth.js'
import * as controller from './recognition.controller.js'

const router = Router()
router.use(authRequired)
router.post('/', controller.create)
router.get('/:id', controller.detail)
router.post('/:id/confirm', controller.confirm)
router.post('/:id/retry', controller.retry)

export default router
