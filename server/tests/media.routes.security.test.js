import { Readable } from 'node:stream'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'

const mediaService = vi.hoisted(() => ({
  MEDIA_DELETE_PENDING_PURPOSE: 'observation-delete-pending',
  avatar: vi.fn(),
  create: vi.fn(),
  getAvatarContent: vi.fn(),
  getPrivateContent: vi.fn(),
  presign: vi.fn(),
  purgePendingMedia: vi.fn(),
  serializeMedia: vi.fn((media) => media),
  upload: vi.fn()
}))

vi.mock('../src/modules/media/media.service.js', () => mediaService)

import { createApp } from '../src/app.js'
import { signToken } from '../src/utils/jwt.js'

describe('私人媒体路由', () => {
  const token = signToken({ userId: 7 })

  beforeEach(() => {
    vi.clearAllMocks()
    mediaService.getPrivateContent.mockResolvedValue({
      stream: Readable.from(Buffer.from('jpeg')),
      mimeType: 'image/jpeg',
      size: 4
    })
  })

  it.each([
    '/api/media/content/5c85f65c-f59f-43e5-aee9-384b04478f42',
    '/api/media/public/5c85f65c-f59f-43e5-aee9-384b04478f42'
  ])('%s 未登录不可读取', async (path) => {
    const response = await request(createApp()).get(path)
    expect(response.status).toBe(401)
    expect(mediaService.getPrivateContent).not.toHaveBeenCalled()
  })

  it('鉴权读取把 JWT 用户传给服务并禁止共享缓存', async () => {
    const response = await request(createApp())
      .get('/api/media/content/5c85f65c-f59f-43e5-aee9-384b04478f42')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toMatch(/^image\/jpeg/)
    expect(response.headers['cache-control']).toBe('private, no-store')
    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(mediaService.getPrivateContent).toHaveBeenCalledWith(
      7,
      '5c85f65c-f59f-43e5-aee9-384b04478f42'
    )
  })

  it('multipart 超过 10MB 返回 413，且不会进入存储服务', async () => {
    const response = await request(createApp())
      .post('/api/media/upload')
      .set('Authorization', `Bearer ${token}`)
      .field('purpose', 'diary-draft')
      .attach('file', Buffer.alloc(10 * 1024 * 1024 + 1), {
        filename: 'large.jpg',
        contentType: 'image/jpeg'
      })

    expect(response.status).toBe(413)
    expect(response.body).toMatchObject({ code: 413, message: '图片不能超过 10MB' })
    expect(mediaService.upload).not.toHaveBeenCalled()
  })
})
