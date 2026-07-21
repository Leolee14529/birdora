import { asyncHandler, ok } from '../../utils/appError.js'
import * as service from './media.service.js'

export const presign = asyncHandler(async (req, res) => {
  ok(res, await service.presign(req.userId, req.body))
})

export const create = asyncHandler(async (req, res) => {
  ok(res, await service.create(req.userId, req.body))
})

export const upload = asyncHandler(async (req, res) => {
  ok(res, await service.upload(req.userId, req.file, req.body?.purpose))
})

export const privateContent = asyncHandler(async (req, res) => {
  const { stream, mimeType, size } = await service.getPrivateContent(req.userId, req.params.publicId)
  res.set('Content-Type', mimeType || 'application/octet-stream')
  res.set('Cache-Control', 'private, no-store')
  res.set('X-Content-Type-Options', 'nosniff')
  if (size) res.set('Content-Length', String(size))
  stream.pipe(res)
})

export const avatar = asyncHandler(async (req, res) => {
  const { stream, mimeType, size } = await service.getAvatarContent(req.params.id)
  res.set('Content-Type', mimeType || 'image/jpeg')
  res.set('Cache-Control', 'public, max-age=600')
  if (size) res.set('Content-Length', String(size))
  stream.pipe(res)
})
