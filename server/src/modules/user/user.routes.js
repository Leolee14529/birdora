import { Router } from 'express'
import * as userController from './user.controller.js'
import { authRequired } from '../../middlewares/auth.js'

const router = Router()

router.get('/me', authRequired, userController.getMe)
router.put('/me', authRequired, userController.updateMe)
router.get('/me/stats', authRequired, userController.stats)
router.get('/me/achievements', authRequired, userController.achievements)
router.delete('/me', authRequired, userController.deleteMe)

export default router
