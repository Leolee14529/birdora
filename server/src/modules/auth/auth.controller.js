import { asyncHandler, ok } from '../../utils/appError.js'
import * as authService from './auth.service.js'

export const register = asyncHandler(async (req, res) => {
  ok(res, await authService.register(req.body))
})

export const login = asyncHandler(async (req, res) => {
  ok(res, await authService.login(req.body))
})

export const wxLogin = asyncHandler(async (req, res) => {
  ok(res, await authService.wxLogin(req.body))
})

export const me = asyncHandler(async (req, res) => {
  ok(res, await authService.getMe(req.userId))
})
