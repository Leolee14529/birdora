import { beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  observation: {
    create: vi.fn(),
    findUnique: vi.fn(),
    delete: vi.fn()
  },
  reviewTask: {
    deleteMany: vi.fn()
  },
  recognitionTask: {
    deleteMany: vi.fn()
  },
  mediaAsset: {
    findMany: vi.fn(),
    updateMany: vi.fn()
  },
  $transaction: vi.fn(async (fn) => fn(prisma))
}))

const mediaService = vi.hoisted(() => ({
  MEDIA_DELETE_PENDING_PURPOSE: 'observation-delete-pending',
  purgePendingMedia: vi.fn(),
  serializeMedia: vi.fn((media) => ({
    id: media.id,
    purpose: media.purpose,
    contentUrl: `/api/media/content/${media.publicId}`
  }))
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/modules/media/media.service.js', () => mediaService)

import { create, remove } from '../src/modules/observation/observation.service.js'

describe('私人日记服务', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 0 })
    mediaService.purgePendingMedia.mockResolvedValue({ removed: 0, failed: 0 })
  })

  it('在同一事务中创建手动日记并绑定最多九张本人草稿图片', async () => {
    const drafts = [
      { id: 11, userId: 1, publicId: 'media-11', purpose: 'diary-draft' },
      { id: 12, userId: 1, publicId: 'media-12', purpose: 'diary-draft' }
    ]
    prisma.mediaAsset.findMany.mockResolvedValue(drafts)
    prisma.observation.create.mockResolvedValue({ id: 7, userId: 1 })
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 2 })
    prisma.observation.findUnique.mockResolvedValue({
      id: 7,
      userId: 1,
      source: 'manual',
      mediaAssets: drafts.map((item) => ({ ...item, purpose: 'observation' }))
    })

    const result = await create(1, {
      title: '西溪清晨观测',
      status: 'pending',
      mediaIds: [11, 12]
    })

    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(prisma.mediaAsset.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        id: { in: [11, 12] },
        userId: 1,
        purpose: 'diary-draft',
        observationId: null,
        postId: null,
        type: 'image',
        expiresAt: { gt: expect.any(Date) }
      })
    }))
    expect(prisma.observation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: 1, source: 'manual' })
    })
    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        id: { in: [11, 12] },
        userId: 1,
        purpose: 'diary-draft',
        observationId: null
      }),
      data: { observationId: 7, purpose: 'observation', expiresAt: null }
    })
    expect(result.mediaAssets[0]).not.toHaveProperty('objectKey')
    expect(result.mediaAssets[0].contentUrl).toBe('/api/media/content/media-11')
  })

  it.each([
    [[11, 11], '日记图片编号不能重复'],
    [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], '每篇日记最多上传 9 张图片']
  ])('整包拒绝非法媒体编号 %#', async (mediaIds, message) => {
    await expect(create(1, { mediaIds })).rejects.toMatchObject({ message, status: 400 })
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('跨账号、已过期或已绑定媒体导致整篇日记不创建', async () => {
    prisma.mediaAsset.findMany.mockResolvedValue([{ id: 11, userId: 1 }])

    await expect(create(1, { title: '不能部分写入', mediaIds: [11, 99] }))
      .rejects.toMatchObject({ message: '日记图片不可用，请重新选择', status: 400 })

    expect(prisma.observation.create).not.toHaveBeenCalled()
    expect(prisma.mediaAsset.updateMany).not.toHaveBeenCalled()
  })

  it('并发占用草稿时通过更新计数触发事务回滚', async () => {
    prisma.mediaAsset.findMany.mockResolvedValue([{ id: 11, userId: 1 }])
    prisma.observation.create.mockResolvedValue({ id: 7, userId: 1 })
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 0 })

    await expect(create(1, { mediaIds: [11] }))
      .rejects.toMatchObject({ message: '日记图片不可用，请重新选择', status: 409 })
  })

  it('删除日记将媒体标记为可重试清理，再清理对象和数据库行', async () => {
    const media = [
      { id: 21, userId: 1, objectKey: '1/diary/21.jpg' },
      { id: 22, userId: 1, objectKey: '1/diary/22.jpg' }
    ]
    prisma.observation.findUnique.mockResolvedValue({ id: 7, userId: 1 })
    prisma.mediaAsset.findMany.mockResolvedValue(media)
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 2 })
    mediaService.purgePendingMedia.mockResolvedValue({ removed: 1, failed: 1 })

    const result = await remove(1, '7')

    expect(prisma.reviewTask.deleteMany).toHaveBeenCalledWith({ where: { userId: 1, observationId: 7 } })
    expect(prisma.recognitionTask.deleteMany).toHaveBeenCalledWith({
      where: {
        userId: 1,
        OR: [
          { observationId: 7 },
          { mediaId: { in: [21, 22] } }
        ]
      }
    })
    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [21, 22] }, userId: 1, observationId: 7 },
      data: expect.objectContaining({
        observationId: null,
        purpose: 'observation-delete-pending',
        expiresAt: expect.any(Date)
      })
    })
    expect(prisma.observation.delete).toHaveBeenCalledWith({ where: { id: 7 } })
    expect(mediaService.purgePendingMedia).toHaveBeenCalledWith(media)
    expect(result).toEqual({ id: 7, mediaCleanupPending: 1 })
  })

  it('不是当前用户的记录不执行删除或对象清理', async () => {
    prisma.observation.findUnique.mockResolvedValue({ id: 7, userId: 2 })

    await expect(remove(1, '7')).rejects.toMatchObject({ message: '记录不存在', status: 404 })
    expect(prisma.mediaAsset.findMany).not.toHaveBeenCalled()
    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(mediaService.purgePendingMedia).not.toHaveBeenCalled()
  })
})
