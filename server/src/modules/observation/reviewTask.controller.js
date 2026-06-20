import { asyncHandler, ok } from '../../utils/appError.js'
import * as service from './reviewTask.service.js'

export const list = asyncHandler(async (req, res) => {
  ok(res, await service.list(req.userId))
})

export const create = asyncHandler(async (req, res) => {
  ok(res, await service.create(req.userId, req.body))
})

export const update = asyncHandler(async (req, res) => {
  ok(res, await service.update(req.userId, req.params.id, req.body))
})
