import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  mediaAsset: {
    findFirst: vi.fn(),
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

const mediaService = vi.hoisted(() => ({
  AVATAR_DELETE_PENDING_PURPOSE: 'avatar-delete-pending',
  EXPIRY_DELETE_PENDING_PURPOSE: 'expiry-delete-pending',
  MEDIA_UPLOAD_STAGED_PURPOSE: 'upload-staged',
  MEDIA_DELETE_PENDING_PURPOSE: 'observation-delete-pending',
  OBJECT_DELETE_CLAIMED_PURPOSE: 'object-delete-claimed',
  RECOGNITION_TASK_PURPOSE: 'recognition-task',
  purgeClaimedMedia: vi.fn()
}))

const accountCleanup = vi.hoisted(() => ({ cleanupAccountTombstones: vi.fn() }))
const assertProductionConfig = vi.hoisted(() => vi.fn())

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/config/index.js', () => ({ assertProductionConfig }))
vi.mock('../src/modules/media/media.service.js', () => mediaService)
vi.mock('../src/modules/user/accountDeletion.cleanup.js', () => accountCleanup)

import { cleanupExpired, runCleanupCli } from '../src/modules/recognition/recognition.cleanup.js'

describe('过期媒体可重试清理', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prisma.mediaAsset.findMany.mockResolvedValue([
      { id: 41, objectKey: '7/diary-draft/expired.jpg', purpose: 'diary-draft' }
    ])
    prisma.mediaAsset.findFirst.mockResolvedValue({ id: 41 })
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 1 })
    prisma.mediaAsset.deleteMany.mockResolvedValue({ count: 1 })
    mediaService.purgeClaimedMedia.mockImplementation(async (item, where, options) => {
      await options.beforeDelete(prisma)
      return { removed: true, objectDeleted: true }
    })
  })

  afterEach(() => {
    process.exitCode = undefined
    vi.restoreAllMocks()
  })

  it('独立 cleanup 入口先执行生产配置校验且不会启动清理', async () => {
    const execute = vi.fn()
    const disconnect = vi.fn()
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    assertProductionConfig.mockImplementationOnce(() => {
      const error = new Error('minio secret minioadmin')
      error.code = 'CONFIG_INVALID'
      throw error
    })

    await runCleanupCli({ execute, disconnect })

    expect(assertProductionConfig).toHaveBeenCalledOnce()
    expect(execute).not.toHaveBeenCalled()
    expect(disconnect).toHaveBeenCalledOnce()
    expect(process.exitCode).toBe(1)
    expect(log).toHaveBeenCalledWith('[CLEANUP_RUN_FAILED]', {
      name: 'Error',
      code: 'CONFIG_INVALID'
    })
    expect(JSON.stringify(log.mock.calls)).not.toContain('minioadmin')
    log.mockRestore()
  })

  it('先原子声明待删除状态，再删除对象和数据库关系', async () => {
    const result = await cleanupExpired()

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: {
        id: 41,
        purpose: { in: ['recognition', 'recognition-task', 'diary-draft', 'avatar-draft', 'upload-staged'] },
        expiresAt: { lt: expect.any(Date) },
        observationId: null,
        postId: null,
        avatarFor: null
      },
      data: { purpose: 'expiry-delete-pending', expiresAt: expect.any(Date) }
    })
    expect(mediaService.purgeClaimedMedia).toHaveBeenCalledWith(
      expect.objectContaining({ id: 41, objectKey: '7/diary-draft/expired.jpg' }),
      expect.objectContaining({
        purpose: 'expiry-delete-pending',
        expiresAt: expect.any(Date)
      }),
      expect.objectContaining({ beforeDelete: expect.any(Function) })
    )
    expect(prisma.recognitionTask.deleteMany).toHaveBeenCalledWith({ where: { mediaId: 41 } })
    expect(result).toEqual({ removed: 1, failed: 0 })
  })

  it('进程在 PUT/激活之间崩溃后，cron 会回收过期 staged 指针与对象', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue({ id: 43 })
    prisma.mediaAsset.findMany.mockResolvedValue([
      { id: 43, objectKey: '7/diary-draft/staged.jpg', purpose: 'upload-staged' }
    ])

    const result = await cleanupExpired()

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        id: 43,
        purpose: { in: expect.arrayContaining(['upload-staged']) },
        expiresAt: { lt: expect.any(Date) }
      }),
      data: { purpose: 'expiry-delete-pending', expiresAt: expect.any(Date) }
    })
    expect(mediaService.purgeClaimedMedia).toHaveBeenCalledWith(
      expect.objectContaining({ objectKey: '7/diary-draft/staged.jpg' }),
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toEqual({ removed: 1, failed: 0 })
  })

  it('已持久化的日记删除 tombstone 也先领取短租约，避免重复 cron 并发', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue({ id: 42 })
    prisma.mediaAsset.findMany.mockResolvedValue([
      { id: 42, objectKey: '7/diary/expired.jpg', purpose: 'observation-delete-pending' }
    ])

    const result = await cleanupExpired()

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: {
        id: 42,
        purpose: 'observation-delete-pending',
        OR: [{ expiresAt: null }, { expiresAt: { lt: expect.any(Date) } }],
        observationId: null,
        postId: null,
        avatarFor: null
      },
      data: { purpose: 'expiry-delete-pending', expiresAt: expect.any(Date) }
    })
    expect(mediaService.purgeClaimedMedia).toHaveBeenCalledWith(
      expect.objectContaining({ id: 42 }),
      expect.objectContaining({ purpose: 'expiry-delete-pending' }),
      expect.any(Object)
    )
    expect(result).toEqual({ removed: 1, failed: 0 })
  })

  it('对象存储失败时保留已声明的数据库行供下次重试', async () => {
    mediaService.purgeClaimedMedia.mockRejectedValue(new Error('storage offline'))

    const result = await cleanupExpired()

    expect(result).toEqual({ removed: 0, failed: 1 })
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('声明失败表示媒体已被其他流程绑定，不删除对象', async () => {
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 0 })

    const result = await cleanupExpired()

    expect(result).toEqual({ removed: 0, failed: 0 })
    expect(mediaService.purgeClaimedMedia).not.toHaveBeenCalled()
  })

  it('用 keyset 有界分页扫描完整快照，单对象失败不饿死更高 ID', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue({ id: 43 })
    prisma.mediaAsset.findMany
      .mockResolvedValueOnce([
        { id: 41, objectKey: '7/expired-41.jpg', purpose: 'diary-draft' },
        { id: 42, objectKey: '7/expired-42.jpg', purpose: 'diary-draft' }
      ])
      .mockResolvedValueOnce([
        { id: 43, objectKey: '7/expired-43.jpg', purpose: 'diary-draft' }
      ])
    mediaService.purgeClaimedMedia.mockRejectedValueOnce(new Error('one object unavailable'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await cleanupExpired({ take: 2 })

    expect(prisma.mediaAsset.findMany).toHaveBeenCalledTimes(2)
    expect(prisma.mediaAsset.findMany.mock.calls[1][0]).toMatchObject({
      where: { id: { gt: 42, lte: 43 } },
      take: 2,
      orderBy: { id: 'asc' }
    })
    expect(result).toEqual({ removed: 2, failed: 1 })
    log.mockRestore()
  })
})
