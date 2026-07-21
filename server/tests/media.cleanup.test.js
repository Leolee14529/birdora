import { beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  mediaAsset: {
    findMany: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn()
  },
  recognitionTask: {
    deleteMany: vi.fn()
  },
  $transaction: vi.fn(async (fn) => fn(prisma)),
  $disconnect: vi.fn()
}))

const mediaService = vi.hoisted(() => ({ deleteObject: vi.fn() }))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/modules/media/media.service.js', () => mediaService)

import { cleanupExpired } from '../src/modules/recognition/recognition.cleanup.js'

describe('过期媒体可重试清理', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prisma.mediaAsset.findMany.mockResolvedValue([
      { id: 41, objectKey: '7/diary-draft/expired.jpg' }
    ])
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 1 })
    prisma.mediaAsset.deleteMany.mockResolvedValue({ count: 1 })
  })

  it('先原子声明待删除状态，再删除对象和数据库关系', async () => {
    const result = await cleanupExpired()

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: {
        id: 41,
        expiresAt: { lt: expect.any(Date) },
        observationId: null,
        postId: null,
        avatarFor: null
      },
      data: { purpose: 'expiry-delete-pending' }
    })
    expect(mediaService.deleteObject).toHaveBeenCalledWith('7/diary-draft/expired.jpg')
    expect(prisma.recognitionTask.deleteMany).toHaveBeenCalledWith({ where: { mediaId: 41 } })
    expect(prisma.mediaAsset.deleteMany).toHaveBeenCalledWith({
      where: {
        id: 41,
        purpose: 'expiry-delete-pending',
        observationId: null,
        postId: null,
        avatarFor: null
      }
    })
    expect(result).toEqual({ removed: 1, failed: 0 })
  })

  it('对象存储失败时保留已声明的数据库行供下次重试', async () => {
    mediaService.deleteObject.mockRejectedValue(new Error('storage offline'))

    const result = await cleanupExpired()

    expect(result).toEqual({ removed: 0, failed: 1 })
    expect(prisma.$transaction).not.toHaveBeenCalled()
    expect(prisma.mediaAsset.deleteMany).not.toHaveBeenCalled()
  })

  it('声明失败表示媒体已被其他流程绑定，不删除对象', async () => {
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 0 })

    const result = await cleanupExpired()

    expect(result).toEqual({ removed: 0, failed: 0 })
    expect(mediaService.deleteObject).not.toHaveBeenCalled()
  })
})
