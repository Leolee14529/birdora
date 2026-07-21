import { Router } from 'express'
import { authRequired } from '../../middlewares/auth.js'
import * as controller from './recognition.controller.js'
import { createRateLimit } from '../../middlewares/rateLimit.js'

const router = Router()
const recognitionMutationRateLimit = createRateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  keyGenerator: (req) => `user:${req.userId}`
})
router.use(authRequired)
router.post('/', recognitionMutationRateLimit, controller.create)
router.get('/:id', controller.detail)
router.post('/:id/confirm', controller.confirm)
router.post('/:id/retry', recognitionMutationRateLimit, controller.retry)

export default router
