import { beforeEach, describe, expect, it, vi } from 'vitest'
import sharp from 'sharp'

const prisma = vi.hoisted(() => ({
  mediaAsset: {
    create: vi.fn(),
    findFirst: vi.fn(),
    deleteMany: vi.fn()
  }
}))

const minio = vi.hoisted(() => ({
  minioClient: {
    putObject: vi.fn(),
    getObject: vi.fn(),
    removeObject: vi.fn()
  },
  publicMinioClient: {
    presignedPutObject: vi.fn()
  },
  BUCKET: 'birdora-test',
  ensureBucket: vi.fn()
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/db/minio.js', () => minio)

import {
  create as registerUploadedMedia,
  getPrivateContent,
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
    prisma.mediaAsset.deleteMany.mockResolvedValue({ count: 1 })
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
      purpose: 'diary-draft',
      mimeType: 'image/jpeg'
    })
    expect(createData.expiresAt.getTime()).toBeGreaterThanOrEqual(before + 24 * 60 * 60 * 1000 - 1000)
    expect(result).not.toHaveProperty('objectKey')
    expect(result).not.toHaveProperty('userId')
    expect(result.contentUrl).toBe('/api/media/content/5c85f65c-f59f-43e5-aee9-384b04478f42')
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
        purpose: { not: 'observation-delete-pending' },
        OR: [{ expiresAt: null }, { expiresAt: { gt: expect.any(Date) } }]
      }
    })
  })

  it('旧预签名登记入口不能直接绑定日记或帖子', async () => {
    await expect(registerUploadedMedia(7, {
      objectKey: '7/avatar-draft/example.upload',
      type: 'image',
      observationId: 99
    })).rejects.toMatchObject({
      message: '媒体关联必须通过对应业务接口完成',
      status: 400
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
    minio.minioClient.removeObject.mockRejectedValueOnce(new Error('storage offline'))

    const result = await purgePendingMedia([
      { id: 31, userId: 7, objectKey: '7/diary/31.jpg' }
    ])

    expect(result).toEqual({ removed: 0, failed: 1 })
    expect(prisma.mediaAsset.deleteMany).not.toHaveBeenCalled()
  })
})
