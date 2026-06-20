import { asyncHandler, ok } from '../../utils/appError.js'
import * as service from './recognition.service.js'

export const create = asyncHandler(async (req, res) => {
  const task = await service.create(req.userId, req.body)
  res.status(202).json({ code: 0, message: 'ok', data: task })
})

export const detail = asyncHandler(async (req, res) => {
  ok(res, await service.detail(req.userId, req.params.id))
})

export const confirm = asyncHandler(async (req, res) => {
  ok(res, await service.confirm(req.userId, req.params.id, req.body))
})

export const retry = asyncHandler(async (req, res) => {
  const task = await service.retry(req.userId, req.params.id)
  res.status(202).json({ code: 0, message: 'ok', data: task })
})
