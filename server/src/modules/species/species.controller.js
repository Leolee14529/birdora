import { asyncHandler, ok } from '../../utils/appError.js'
import * as speciesService from './species.service.js'

const SAFE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function clearPhotoHeaders(res) {
  for (const name of ['Content-Type', 'Content-Length', 'ETag']) res.removeHeader(name)
  res.set('Cache-Control', 'no-store')
}

export const list = asyncHandler(async (req, res) => {
  ok(res, await speciesService.list(req.query))
})

export const detail = asyncHandler(async (req, res) => {
  ok(res, await speciesService.getById(req.params.id))
})

export const hot = asyncHandler(async (req, res) => {
  ok(res, await speciesService.hot(req.query.limit))
})

export const photo = asyncHandler(async (req, res, next) => {
  const metadata = await speciesService.getPhotoMetadata(req.params.id)
  const { mimeType, size, etag } = metadata
  const safeType = SAFE_IMAGE_TYPES.has(mimeType) ? mimeType : 'application/octet-stream'

  res.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800')
  if (/^[A-Za-z0-9:._-]{1,128}$/.test(etag || '')) res.set('ETag', `"${etag}"`)
  if (req.fresh) return res.status(304).end()

  let stream
  try {
    stream = await speciesService.openPhotoStream(metadata)
  } catch (error) {
    clearPhotoHeaders(res)
    throw error
  }

  res.set('Content-Type', safeType)
  res.set('X-Content-Type-Options', 'nosniff')
  if (Number.isSafeInteger(size) && size > 0) res.set('Content-Length', String(size))

  stream.once('error', (error) => {
    if (res.headersSent) res.destroy(error)
    else {
      clearPhotoHeaders(res)
      next(error)
    }
  })
  stream.pipe(res)
})
