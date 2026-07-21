import { Router } from 'express'
import * as defaultAuthController from './auth.controller.js'
import { authRequired } from '../../middlewares/auth.js'
import { createRateLimit } from '../../middlewares/rateLimit.js'
import config from '../../config/index.js'

export function createAuthRouter({
  authController = defaultAuthController,
  wxLoginRateLimit = createRateLimit(config.authRateLimit)
} = {}) {
  const router = Router()

  router.post('/register', authController.register)
  router.post('/login', authController.login)
  router.post('/wx-login', wxLoginRateLimit, authController.wxLogin)
  router.get('/me', authRequired, authController.me)

  return router
}

export default createAuthRouter()
