import { asyncHandler, ok } from '../../utils/appError.js'
import * as userService from './user.service.js'

export const getMe = asyncHandler(async (req, res) => {
  ok(res, await userService.getProfile(req.userId))
})

export const updateMe = asyncHandler(async (req, res) => {
  ok(res, await userService.updateProfile(req.userId, req.body))
})

export const stats = asyncHandler(async (req, res) => {
  ok(res, await userService.getStats(req.userId))
})

export const achievements = asyncHandler(async (req, res) => {
  ok(res, await userService.getAchievements(req.userId))
})

export const deleteMe = asyncHandler(async (req, res) => {
  ok(res, await userService.deleteAccount(req.userId, req.body))
})
