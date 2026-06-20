import { asyncHandler, ok } from '../../utils/appError.js'
import * as speciesService from './species.service.js'

export const list = asyncHandler(async (req, res) => {
  ok(res, await speciesService.list(req.query))
})

export const detail = asyncHandler(async (req, res) => {
  ok(res, await speciesService.getById(req.params.id))
})

export const hot = asyncHandler(async (req, res) => {
  ok(res, await speciesService.hot(req.query.limit))
})
