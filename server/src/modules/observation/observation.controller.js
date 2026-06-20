import { asyncHandler, ok } from '../../utils/appError.js'
import * as service from './observation.service.js'

export const list = asyncHandler(async (req, res) => {
  ok(res, await service.list(req.userId, req.query))
})

export const detail = asyncHandler(async (req, res) => {
  ok(res, await service.getById(req.userId, req.params.id))
})

export const create = asyncHandler(async (req, res) => {
  ok(res, await service.create(req.userId, req.body))
})

export const update = asyncHandler(async (req, res) => {
  ok(res, await service.update(req.userId, req.params.id, req.body))
})

export const remove = asyncHandler(async (req, res) => {
  ok(res, await service.remove(req.userId, req.params.id))
})
