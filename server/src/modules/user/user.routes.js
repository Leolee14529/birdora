import { Router } from 'express'
import * as userController from './user.controller.js'
import { authRequired } from '../../middlewares/auth.js'
import { createRateLimit } from '../../middlewares/rateLimit.js'

const router = Router()
const accountDeletionRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => `user:${req.userId}`
})

router.get('/me', authRequired, userController.getMe)
router.put('/me', authRequired, userController.updateMe)
router.get('/me/stats', authRequired, userController.stats)
router.get('/me/achievements', authRequired, userController.achievements)
router.delete('/me', authRequired, accountDeletionRateLimit, userController.deleteMe)

export default router
