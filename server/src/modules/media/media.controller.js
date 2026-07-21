import { asyncHandler, ok } from '../../utils/appError.js'
import { pipeline } from 'node:stream/promises'
import * as service from './media.service.js'

export const presign = asyncHandler(async (req, res) => {
  ok(res, await service.presign(req.userId, req.body))
})

export const create = asyncHandler(async (req, res) => {
  ok(res, await service.create(req.userId, req.body))
})

export const upload = asyncHandler(async (req, res) => {
  if (req.markConcurrencyWorkStarted?.() === false || req.isConcurrencyRequestCanceled?.()) {
    req.releaseConcurrencySlot?.()
    return
  }
  let result
  try {
    result = await service.upload(req.userId, req.file, req.body?.purpose)
  } finally {
    req.releaseConcurrencySlot?.()
  }
  ok(res, result)
})

export const privateContent = asyncHandler(async (req, res) => {
  const { stream, mimeType, size } = await service.getPrivateContent(req.userId, req.params.publicId)
  res.set('Content-Type', mimeType || 'application/octet-stream')
  res.set('Cache-Control', 'private, no-store')
  res.set('X-Content-Type-Options', 'nosniff')
  if (size) res.set('Content-Length', String(size))
  try {
    await pipeline(stream, res)
  } catch (error) {
    // pipeline 会同时销毁源流和响应，避免 MinIO 半程断流成为未捕获异常
    // 或悬挂请求。若尚可安全交给 Express 返回 500，再继续抛出。
    if (!res.headersSent && !res.destroyed) throw error
  }
})
