import { Readable } from 'node:stream'
import { EventEmitter } from 'node:events'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'

const prisma = vi.hoisted(() => ({
  user: { findUnique: vi.fn() }
}))

const mediaService = vi.hoisted(() => ({
  MEDIA_DELETE_PENDING_PURPOSE: 'observation-delete-pending',
  create: vi.fn(),
  getPrivateContent: vi.fn(),
  presign: vi.fn(),
  purgePendingMedia: vi.fn(),
  serializeMedia: vi.fn((media) => media),
  upload: vi.fn()
}))

vi.mock('../src/modules/media/media.service.js', () => mediaService)
vi.mock('../src/db/prisma.js', () => ({ default: prisma }))

import { createApp } from '../src/app.js'
import { signToken } from '../src/utils/jwt.js'
import { upload as uploadController } from '../src/modules/media/media.controller.js'
import { handleUploadParseResult } from '../src/modules/media/media.routes.js'
import { createConcurrencyLimit } from '../src/middlewares/concurrencyLimit.js'

describe('私人媒体路由', () => {
  const token = signToken({ userId: 7 })

  beforeEach(() => {
    vi.clearAllMocks()
    prisma.user.findUnique.mockResolvedValue({ publicIdKey: 'birdora-7' })
    mediaService.getPrivateContent.mockResolvedValue({
      stream: Readable.from(Buffer.from('jpeg')),
      mimeType: 'image/jpeg',
      size: 4
    })
    mediaService.upload.mockResolvedValue({ id: 31 })
  })

  it('可枚举的历史数字头像路径固定退役且不访问存储', async () => {
    const response = await request(createApp()).get('/api/media/31/avatar')

    expect(response.status).toBe(410)
    expect(response.body).toMatchObject({ code: 410, message: '头像读取路径已停用' })
    expect(mediaService.getPrivateContent).not.toHaveBeenCalled()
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

  it('MinIO 返回部分内容后断流会终止响应而不会留下未处理的源流错误', async () => {
    const broken = new Readable({
      read() {
        if (this.started) return
        this.started = true
        this.push(Buffer.from('part'))
        setImmediate(() => this.destroy(new Error('storage disconnected')))
      }
    })
    mediaService.getPrivateContent.mockResolvedValue({
      stream: broken,
      mimeType: 'image/jpeg',
      size: 8
    })

    await expect(request(createApp())
      .get('/api/media/content/5c85f65c-f59f-43e5-aee9-384b04478f42')
      .set('Authorization', `Bearer ${token}`))
      .rejects.toThrow()

    expect(broken.destroyed).toBe(true)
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

  it('multipart 只允许 purpose + file 两个 part，额外文本字段在服务前拒绝', async () => {
    const response = await request(createApp())
      .post('/api/media/upload')
      .set('Authorization', `Bearer ${token}`)
      .field('purpose', 'diary-draft')
      .field('extra', 'unbounded-text')
      .attach('file', Buffer.from('jpeg'), {
        filename: 'small.jpg',
        contentType: 'image/jpeg'
      })

    expect(response.status).toBe(400)
    expect(response.body).toMatchObject({ code: 400, message: '图片上传格式不正确' })
    expect(mediaService.upload).not.toHaveBeenCalled()
  })

  it('同一用户第 2 个在途上传会在 multipart/Sharp 前返回 429', async () => {
    let releaseUpload
    let markStarted
    const started = new Promise((resolve) => { markStarted = resolve })
    mediaService.upload.mockImplementationOnce(() => {
      markStarted()
      return new Promise((resolve) => { releaseUpload = resolve })
    })

    const first = request(createApp())
      .post('/api/media/upload')
      .set('Authorization', `Bearer ${token}`)
      .field('purpose', 'diary-draft')
      .attach('file', Buffer.from('jpeg'), {
        filename: 'first.jpg',
        contentType: 'image/jpeg'
      })
      .then((response) => response)
    await started

    const blocked = await request(createApp())
      .post('/api/media/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'multipart/form-data; boundary=broken')
      .send(Buffer.alloc(1024))

    expect(blocked.status).toBe(429)
    expect(blocked.body).toMatchObject({ code: 429, message: '已有图片正在处理，请稍后再试' })
    expect(mediaService.upload).toHaveBeenCalledTimes(1)

    releaseUpload({ id: 31 })
    expect((await first).status).toBe(200)
  })

  it('客户端 close 后后台上传仍占用 slot，直到 service Promise settle', async () => {
    let releaseUpload
    let markStarted
    const started = new Promise((resolve) => { markStarted = resolve })
    mediaService.upload.mockImplementationOnce(() => {
      markStarted()
      return new Promise((resolve) => { releaseUpload = resolve })
    })

    const limit = createConcurrencyLimit({
      globalMax: 1,
      perKeyMax: 1,
      keyGenerator: (req) => `user:${req.userId}`
    })
    const responseDouble = () => Object.assign(new EventEmitter(), {
      statusCode: 200,
      status(code) { this.statusCode = code; return this },
      json: vi.fn(function json() { return this })
    })
    const firstReq = {
      userId: 7,
      file: { buffer: Buffer.from('jpeg') },
      body: { purpose: 'diary-draft' }
    }
    const firstRes = responseDouble()
    limit(firstReq, firstRes, vi.fn())
    const processing = uploadController(firstReq, firstRes, vi.fn())
    await started
    firstRes.emit('close')

    const blockedRes = responseDouble()
    const blockedNext = vi.fn()
    limit({ userId: 7 }, blockedRes, blockedNext)
    expect(blockedRes.statusCode).toBe(429)
    expect(blockedNext).not.toHaveBeenCalled()
    expect(mediaService.upload).toHaveBeenCalledTimes(1)

    releaseUpload({ id: 31 })
    await processing

    const afterRes = responseDouble()
    const afterNext = vi.fn()
    limit({ userId: 7 }, afterRes, afterNext)
    expect(afterNext).toHaveBeenCalledOnce()
    afterRes.emit('finish')
  })

  it('解析完成前 close 会标记 canceled，后续 controller 不得启动 service', async () => {
    const limit = createConcurrencyLimit({
      globalMax: 1,
      perKeyMax: 1,
      keyGenerator: (req) => `user:${req.userId}`
    })
    const req = Object.assign(new EventEmitter(), {
      userId: 7,
      aborted: false,
      file: { buffer: Buffer.from('jpeg') },
      body: { purpose: 'diary-draft' }
    })
    const res = Object.assign(new EventEmitter(), { destroyed: false })
    const next = vi.fn()
    limit(req, res, next)
    expect(next).toHaveBeenCalledOnce()

    // 模拟 slot middleware 已 next 到异步 multipart parser，但 parser 尚未回调。
    res.destroyed = true
    res.emit('close')
    await uploadController(req, res, vi.fn())

    expect(req.isConcurrencyRequestCanceled()).toBe(true)
    expect(mediaService.upload).not.toHaveBeenCalled()
  })

  it.each([
    ['req 已 aborted', { aborted: true }, { destroyed: false }],
    ['res 已 destroyed', { aborted: false }, { destroyed: true }]
  ])('%s 时进入 limit 不计数，也不封死后续上传', (label, reqState, resState) => {
    const limit = createConcurrencyLimit({
      globalMax: 1,
      perKeyMax: 1,
      keyGenerator: (req) => `user:${req.userId}`
    })
    const deadNext = vi.fn()
    limit(
      Object.assign(new EventEmitter(), { userId: 7, ...reqState }),
      Object.assign(new EventEmitter(), resState),
      deadNext
    )
    expect(deadNext).not.toHaveBeenCalled()

    const liveReq = Object.assign(new EventEmitter(), { userId: 7, aborted: false })
    const liveRes = Object.assign(new EventEmitter(), { destroyed: false })
    const liveNext = vi.fn()
    limit(liveReq, liveRes, liveNext)
    expect(liveNext).toHaveBeenCalledOnce()
    liveRes.emit('finish')
  })

  it('parser 回调看到 canceled 时幂等释放 slot 且不 next', () => {
    const release = vi.fn()
    const next = vi.fn()
    handleUploadParseResult({
      aborted: true,
      isConcurrencyRequestCanceled: () => true,
      releaseConcurrencySlot: release
    }, null, next)

    expect(release).toHaveBeenCalledOnce()
    expect(next).not.toHaveBeenCalled()
  })
})
