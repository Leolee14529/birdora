import { beforeEach, describe, expect, it, vi } from 'vitest'
import sharp from 'sharp'

const prisma = vi.hoisted(() => ({
  mediaAsset: {
    aggregate: vi.fn(),
    create: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn()
  },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(async (fn) => fn(prisma))
}))

const minio = vi.hoisted(() => ({
  minioClient: {
    putObject: vi.fn(),
    getObject: vi.fn(),
    removeObject: vi.fn()
  },
  BUCKET: 'birdora-test',
  MINIO_REQUEST_TIMEOUT_MS: 60_000,
  ensureBucket: vi.fn()
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/db/minio.js', () => minio)

import {
  create as registerUploadedMedia,
  getPrivateContent,
  presign,
  purgePendingMedia,
  upload
} from '../src/modules/media/media.service.js'

describe('私人媒体安全边界', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prisma.mediaAsset.create.mockImplementation(async ({ data }) => ({
      id: 31,
      publicId: '5c85f65c-f59f-43e5-aee9-384b04478f42',
      createdAt: new Date('2026-07-22T00:00:00.000Z'),
      ...data
    }))
    prisma.mediaAsset.aggregate.mockResolvedValue({
      _count: { id: 0 },
      _sum: { size: 0 }
    })
    prisma.mediaAsset.count.mockResolvedValue(0)
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 1 })
    prisma.mediaAsset.findUnique.mockImplementation(async () => ({
      id: 31,
      publicId: '5c85f65c-f59f-43e5-aee9-384b04478f42',
      createdAt: new Date('2026-07-22T00:00:00.000Z'),
      userId: 7,
      objectKey: '7/diary-draft/staged.jpg',
      type: 'image',
      purpose: prisma.mediaAsset.updateMany.mock.calls.at(-1)?.[0]?.data?.purpose || 'upload-staged',
      expiresAt: new Date(Date.now() + 60_000),
      mimeType: 'image/jpeg',
      size: 128,
      observationId: null
    }))
    prisma.mediaAsset.deleteMany.mockResolvedValue({ count: 1 })
    prisma.$queryRaw.mockResolvedValue([{
      id: 7,
      publicIdKey: 'birdora-7',
      passwordHash: 'hash',
      avatarMediaId: null
    }])
  })

  it('草稿上传会真实解码、转为 JPEG、限制像素并设置 24 小时过期', async () => {
    const input = await sharp({
      create: { width: 8, height: 6, channels: 3, background: '#2f6b50' }
    }).png().toBuffer()
    const before = Date.now()

    const result = await upload(7, {
      buffer: input,
      mimetype: 'image/png',
      size: input.length
    }, 'diary-draft')

    const put = minio.minioClient.putObject.mock.calls[0]
    expect(put[0]).toBe('birdora-test')
    expect(put[1]).toMatch(/^7\/diary-draft\//)
    expect(put[4]).toEqual({ 'Content-Type': 'image/jpeg' })
    expect((await sharp(put[2]).metadata()).format).toBe('jpeg')
    const createData = prisma.mediaAsset.create.mock.calls[0][0].data
    expect(createData).toMatchObject({
      userId: 7,
      type: 'image',
      purpose: 'upload-staged',
      mimeType: 'image/jpeg'
    })
    const activateCall = prisma.mediaAsset.updateMany.mock.calls[0][0]
    expect(activateCall).toEqual({
      where: expect.objectContaining({ id: 31, userId: 7, purpose: 'upload-staged' }),
      data: { purpose: 'diary-draft', expiresAt: expect.any(Date) }
    })
    expect(createData.expiresAt.getTime()).toBeGreaterThanOrEqual(before + 5 * 60 * 1000 - 1000)
    expect(activateCall.data.expiresAt.getTime()).toBeGreaterThanOrEqual(
      before + 24 * 60 * 60 * 1000 - 1000
    )
    expect(prisma.mediaAsset.create.mock.invocationCallOrder[0])
      .toBeLessThan(minio.minioClient.putObject.mock.invocationCallOrder[0])
    expect(minio.minioClient.putObject.mock.invocationCallOrder[0])
      .toBeLessThan(prisma.mediaAsset.updateMany.mock.invocationCallOrder[0])
    expect(result).not.toHaveProperty('objectKey')
    expect(result).not.toHaveProperty('userId')
    expect(result.contentUrl).toBe('/api/media/content/5c85f65c-f59f-43e5-aee9-384b04478f42')
  })

  it('头像草稿与日记一样经过 multipart 真实解码和 JPEG 重编码', async () => {
    const input = await sharp({
      create: { width: 4, height: 4, channels: 3, background: '#ffffff' }
    }).webp().toBuffer()

    await upload(7, { buffer: input, mimetype: 'image/webp', size: input.length }, 'avatar-draft')

    expect(minio.minioClient.putObject.mock.calls[0][1]).toMatch(/^7\/avatar-draft\/.+\.jpg$/)
    expect(prisma.mediaAsset.create.mock.calls[0][0].data).toMatchObject({
      userId: 7,
      purpose: 'upload-staged',
      mimeType: 'image/jpeg'
    })
    expect(prisma.mediaAsset.updateMany.mock.calls[0][0].data).toMatchObject({
      purpose: 'avatar-draft'
    })
  })

  it('PUT 后若注销先抢到激活行锁，保留 staged 指针供宽限期后回收', async () => {
    const input = await sharp({
      create: { width: 4, height: 4, channels: 3, background: '#ffffff' }
    }).jpeg().toBuffer()
    prisma.$queryRaw
      .mockResolvedValueOnce([{
        id: 7,
        publicIdKey: 'birdora-7',
        passwordHash: 'hash',
        avatarMediaId: null
      }])
      .mockResolvedValueOnce([{
        id: 7,
        publicIdKey: '__birdora_account_deleted__:7:nonce',
        passwordHash: null,
        avatarMediaId: null
      }])

    await expect(upload(7, {
      buffer: input,
      mimetype: 'image/jpeg',
      size: input.length
    }, 'diary-draft')).rejects.toMatchObject({
      message: '账号状态已变更，请重新登录',
      status: 409
    })
    expect(prisma.mediaAsset.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ purpose: 'upload-staged' })
    }))
    expect(minio.minioClient.putObject).toHaveBeenCalledTimes(1)
    expect(minio.minioClient.removeObject).not.toHaveBeenCalled()
    expect(prisma.mediaAsset.deleteMany).not.toHaveBeenCalled()
    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({ id: 31, userId: 7, purpose: 'upload-staged' }),
      data: { expiresAt: expect.any(Date) }
    })
  })

  it('PUT 成功但激活失败时不抢先删指针，由 cron 在硬超时宽限期后回收', async () => {
    const input = await sharp({
      create: { width: 4, height: 4, channels: 3, background: '#ffffff' }
    }).jpeg().toBuffer()
    prisma.mediaAsset.updateMany.mockResolvedValueOnce({ count: 0 })
    await expect(upload(7, {
      buffer: input,
      mimetype: 'image/jpeg',
      size: input.length
    }, 'diary-draft')).rejects.toMatchObject({
      message: '上传任务已失效，请重试',
      status: 409
    })

    expect(minio.minioClient.putObject).toHaveBeenCalledTimes(1)
    expect(minio.minioClient.removeObject).not.toHaveBeenCalled()
    expect(prisma.mediaAsset.deleteMany).not.toHaveBeenCalled()
    expect(prisma.mediaAsset.create.mock.calls[0][0].data.purpose).toBe('upload-staged')
    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledTimes(2)
    expect(prisma.mediaAsset.updateMany.mock.calls[1][0]).toEqual({
      where: expect.objectContaining({ id: 31, userId: 7, purpose: 'upload-staged' }),
      data: { expiresAt: expect.any(Date) }
    })
  })

  it.each([
    [{ buffer: Buffer.from('not-an-image'), mimetype: 'image/jpeg', size: 12 }, '图片已损坏或格式不受支持'],
    [{ buffer: Buffer.from('svg'), mimetype: 'image/svg+xml', size: 3 }, '仅支持 JPG、PNG 或 WebP 图片'],
    [{ buffer: Buffer.alloc(10 * 1024 * 1024 + 1), mimetype: 'image/jpeg', size: 10 * 1024 * 1024 + 1 }, '图片不能超过 10MB']
  ])('拒绝伪造类型、损坏内容或超大文件 %#', async (file, message) => {
    await expect(upload(7, file, 'diary-draft')).rejects.toMatchObject({ message })
    expect(minio.minioClient.putObject).not.toHaveBeenCalled()
    expect(prisma.mediaAsset.create).not.toHaveBeenCalled()
  })

  it('即使声明为 JPEG，也拒绝解码后不在白名单内的格式', async () => {
    const gif = await sharp({
      create: { width: 2, height: 2, channels: 3, background: '#ffffff' }
    }).gif().toBuffer()
    await expect(upload(7, { buffer: gif, mimetype: 'image/jpeg', size: gif.length }, 'diary-draft'))
      .rejects.toMatchObject({ message: '仅支持 JPG、PNG 或 WebP 图片', status: 400 })
    expect(minio.minioClient.putObject).not.toHaveBeenCalled()
  })

  it('拒绝未声明用途，避免生成永久悬空私人对象', async () => {
    await expect(upload(7, { buffer: Buffer.from('x'), mimetype: 'image/jpeg', size: 1 }, 'general'))
      .rejects.toMatchObject({ message: '媒体用途不受支持', status: 400 })
  })

  it('在 user 行锁内执行持久媒体配额检查，超限时不创建 staged 或 PUT', async () => {
    prisma.mediaAsset.aggregate.mockResolvedValue({
      _count: { id: 500 },
      _sum: { size: 1024 }
    })
    const input = await sharp({
      create: { width: 2, height: 2, channels: 3, background: '#ffffff' }
    }).jpeg().toBuffer()

    await expect(upload(7, {
      buffer: input,
      mimetype: 'image/jpeg',
      size: input.length
    }, 'diary-draft')).rejects.toMatchObject({
      message: '私人媒体存储空间已满，请先清理旧记录',
      status: 409
    })

    expect(prisma.mediaAsset.aggregate).toHaveBeenCalledWith({
      where: { userId: 7 },
      _count: { id: true },
      _sum: { size: true }
    })
    expect(prisma.mediaAsset.create).not.toHaveBeenCalled()
    expect(minio.minioClient.putObject).not.toHaveBeenCalled()
  })

  it('读取媒体时在数据库查询中绑定当前用户并拒绝待删除媒体', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue({
      id: 31,
      userId: 7,
      objectKey: '7/diary-draft/file.jpg',
      purpose: 'observation',
      type: 'image',
      mimeType: 'image/jpeg',
      size: 123
    })
    minio.minioClient.getObject.mockResolvedValue({ pipe: vi.fn() })

    await getPrivateContent(7, '5c85f65c-f59f-43e5-aee9-384b04478f42')

    expect(prisma.mediaAsset.findFirst).toHaveBeenCalledWith({
      where: {
        publicId: '5c85f65c-f59f-43e5-aee9-384b04478f42',
        userId: 7,
        purpose: {
          notIn: [
            'observation-delete-pending',
            'account-delete-pending',
            'avatar-delete-pending',
            'expiry-delete-pending',
            'upload-staged',
            'object-delete-claimed'
          ]
        },
        OR: [{ expiresAt: null }, { expiresAt: { gt: expect.any(Date) } }]
      }
    })
  })

  it('旧预签名和媒体登记入口均安全停用', async () => {
    await expect(presign(7, { filename: 'avatar.jpg' })).rejects.toMatchObject({
      message: '预签名直传已停用，请使用受校验的图片上传接口',
      status: 410
    })
    await expect(registerUploadedMedia(7, {
      objectKey: '7/avatar-draft/example.upload',
      type: 'image',
      observationId: 99
    })).rejects.toMatchObject({
      message: '媒体登记接口已停用，请使用受校验的图片上传接口',
      status: 410
    })
    expect(minio.minioClient.getObject).not.toHaveBeenCalled()
    expect(prisma.mediaAsset.create).not.toHaveBeenCalled()
  })

  it('其他用户读取同一 publicId 时只得到不存在', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue(null)
    await expect(getPrivateContent(8, '5c85f65c-f59f-43e5-aee9-384b04478f42'))
      .rejects.toMatchObject({ message: '媒体不存在', status: 404 })
    expect(minio.minioClient.getObject).not.toHaveBeenCalled()
  })

  it('对象删除失败时保留待清理数据库行供定时任务重试', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue({ id: 31 })
    prisma.mediaAsset.count.mockResolvedValue(0)
    minio.minioClient.removeObject.mockRejectedValueOnce(new Error('storage offline'))

    const result = await purgePendingMedia([
      { id: 31, userId: 7, objectKey: '7/diary/31.jpg' }
    ])

    expect(result).toEqual({ removed: 0, failed: 1 })
    expect(prisma.mediaAsset.deleteMany).not.toHaveBeenCalled()
  })

  it('重复 objectKey 仍有其他引用时只删当前 pending 行，不删除共享对象', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue({ id: 31 })
    prisma.mediaAsset.count.mockResolvedValue(1)

    const result = await purgePendingMedia([
      { id: 31, userId: 7, objectKey: '7/legacy/shared.jpg' }
    ])

    expect(result).toEqual({ removed: 1, failed: 0 })
    expect(prisma.mediaAsset.count).toHaveBeenCalledWith({
      where: { objectKey: '7/legacy/shared.jpg', id: { not: 31 } }
    })
    expect(minio.minioClient.removeObject).not.toHaveBeenCalled()
    expect(prisma.mediaAsset.deleteMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        id: 31,
        userId: 7,
        objectKey: '7/legacy/shared.jpg',
        purpose: 'observation-delete-pending'
      })
    })
  })
})
