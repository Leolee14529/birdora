import { asyncHandler, ok } from '../../utils/appError.js'
import * as authService from './auth.service.js'

export function createAuthController(service = authService) {
  return {
    register: asyncHandler(async (req, res) => {
      ok(res, await service.register(req.body))
    }),
    login: asyncHandler(async (req, res) => {
      ok(res, await service.login(req.body))
    }),
    wxLogin: asyncHandler(async (req, res) => {
      ok(res, await service.wxLogin(req.body))
    }),
    me: asyncHandler(async (req, res) => {
      ok(res, await service.getMe(req.userId))
    })
  }
}

const controller = createAuthController()

export const { register, login, wxLogin, me } = controller
