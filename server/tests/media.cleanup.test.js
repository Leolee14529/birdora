import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  mediaAsset: {
    findMany: vi.fn(),
    updateMany: vi.fn(),
    aggregate: vi.fn()
  },
  recognitionTask: { deleteMany: vi.fn() },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(async (fn) => fn(prisma)),
  $disconnect: vi.fn()
}))

const mediaService = vi.hoisted(() => ({
  AVATAR_DELETE_PENDING_PURPOSE: 'avatar-delete-pending',
  EXPIRY_DELETE_PENDING_PURPOSE: 'expiry-delete-pending',
  MEDIA_DELETE_PENDING_PURPOSE: 'observation-delete-pending',
  OBJECT_DELETE_CLAIMED_PURPOSE: 'object-delete-claimed',
  RECOGNITION_TASK_PURPOSE: 'recognition-task',
  purgeClaimedMedia: vi.fn()
}))
const accountCleanup = vi.hoisted(() => ({ cleanupAccountTombstones: vi.fn() }))
const jobLock = vi.hoisted(() => ({ withCleanupJobLock: vi.fn() }))
const assertProductionConfig = vi.hoisted(() => vi.fn())
const config = vi.hoisted(() => ({ minio: { requestTimeoutMs: 60_000 } }))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/config/index.js', () => ({ default: config, assertProductionConfig }))
vi.mock('../src/db/minio.js', () => ({ MINIO_REQUEST_TIMEOUT_MS: 60_000 }))
vi.mock('../src/db/jobLock.js', () => jobLock)
vi.mock('../src/modules/media/media.service.js', () => mediaService)
vi.mock('../src/modules/user/accountDeletion.cleanup.js', () => accountCleanup)

import {
  cleanupExpired,
  getStagedUploadBacklog,
  runCleanup,
  runCleanupCli
} from '../src/modules/recognition/recognition.cleanup.js'

const dbNow = new Date('2026-07-22T00:00:00.000Z')

describe('有界过期媒体清理', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prisma.$queryRaw.mockResolvedValue([{ now: dbNow }])
    prisma.mediaAsset.findMany.mockResolvedValue([
      { id: 41, objectKey: '7/diary-draft/expired.jpg', purpose: 'diary-draft' }
    ])
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 1 })
    prisma.mediaAsset.aggregate.mockResolvedValue({
      _count: { id: 0 },
      _min: { createdAt: null }
    })
    mediaService.purgeClaimedMedia.mockImplementation(async (item, where, options) => {
      await options.beforeDelete(prisma)
      return { removed: true, objectDeleted: true }
    })
    accountCleanup.cleanupAccountTombstones.mockResolvedValue({
      scanned: 0,
      finalized: 0,
      pending: 0,
      failed: 0,
      budgetExhausted: false
    })
    jobLock.withCleanupJobLock.mockImplementation(async (work) => ({
      acquired: true,
      value: await work()
    }))
  })

  afterEach(() => {
    process.exitCode = undefined
    vi.restoreAllMocks()
  })

  it('先用数据库时间 claim，再删除对象和数据库关系', async () => {
    const result = await cleanupExpired()

    expect(prisma.mediaAsset.findMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        observationId: null,
        postId: null,
        avatarFor: null
      }),
      select: { id: true, objectKey: true, purpose: true },
      take: 20,
      orderBy: [
        { expiresAt: { sort: 'asc', nulls: 'first' } },
        { id: 'asc' }
      ]
    })
    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: {
        id: 41,
        purpose: { in: ['recognition', 'recognition-task', 'diary-draft', 'avatar-draft'] },
        expiresAt: { lt: dbNow },
        observationId: null,
        postId: null,
        avatarFor: null
      },
      data: { purpose: 'expiry-delete-pending', expiresAt: expect.any(Date) }
    })
    expect(mediaService.purgeClaimedMedia).toHaveBeenCalledOnce()
    expect(prisma.recognitionTask.deleteMany).toHaveBeenCalledWith({ where: { mediaId: 41 } })
    expect(result).toEqual({ scanned: 1, removed: 1, failed: 0, budgetExhausted: false })
  })

  it('普通 cron 的所有 purpose 选择器都排除 upload-staged marker', async () => {
    prisma.mediaAsset.findMany.mockResolvedValue([])

    const result = await cleanupExpired()

    const serializedWhere = JSON.stringify(prisma.mediaAsset.findMany.mock.calls[0][0].where)
    expect(serializedWhere).not.toContain('upload-staged')
    expect(mediaService.purgeClaimedMedia).not.toHaveBeenCalled()
    expect(result).toEqual({ scanned: 0, removed: 0, failed: 0, budgetExhausted: false })
  })

  it('待删除 tombstone 领取有限租约，避免并发 cron 重复处理', async () => {
    prisma.mediaAsset.findMany.mockResolvedValue([
      { id: 42, objectKey: '7/diary/expired.jpg', purpose: 'observation-delete-pending' }
    ])

    const result = await cleanupExpired()

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: {
        id: 42,
        purpose: 'observation-delete-pending',
        OR: [{ expiresAt: null }, { expiresAt: { lt: dbNow } }],
        observationId: null,
        postId: null,
        avatarFor: null
      },
      data: { purpose: 'expiry-delete-pending', expiresAt: expect.any(Date) }
    })
    expect(result.removed).toBe(1)
  })

  it('对象存储失败时保留 claimed 行并把失败计入结果', async () => {
    mediaService.purgeClaimedMedia.mockRejectedValue(new Error('storage offline'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await cleanupExpired()

    expect(result).toEqual({ scanned: 1, removed: 0, failed: 1, budgetExhausted: false })
    log.mockRestore()
  })

  it('声明失败表示已由其他流程收敛，不访问对象存储', async () => {
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 0 })

    const result = await cleanupExpired()

    expect(mediaService.purgeClaimedMedia).not.toHaveBeenCalled()
    expect(result).toEqual({ scanned: 1, removed: 0, failed: 0, budgetExhausted: false })
  })

  it('每轮只有固定批量，失败项未来租约排序不会固定占住头部', async () => {
    prisma.mediaAsset.findMany.mockResolvedValue([])

    await cleanupExpired({ take: 10 })

    expect(prisma.mediaAsset.findMany).toHaveBeenCalledOnce()
    expect(prisma.mediaAsset.findMany.mock.calls[0][0]).toMatchObject({ take: 10 })
    expect(prisma.mediaAsset.findMany.mock.calls[0][0].orderBy[0])
      .toEqual({ expiresAt: { sort: 'asc', nulls: 'first' } })
  })

  it('墙钟预算耗尽后不再开始下一项，整轮上界为 deadline 加单请求硬超时', async () => {
    const result = await cleanupExpired({ deadlineAt: 0 })

    expect(prisma.mediaAsset.updateMany).not.toHaveBeenCalled()
    expect(mediaService.purgeClaimedMedia).not.toHaveBeenCalled()
    expect(result).toEqual({ scanned: 0, removed: 0, failed: 0, budgetExhausted: true })
  })

  it('staged backlog 暴露数量与最老创建时间供告警', async () => {
    prisma.mediaAsset.aggregate.mockResolvedValue({
      _count: { id: 3 },
      _min: { createdAt: new Date('2026-07-20T00:00:00.000Z') }
    })

    await expect(getStagedUploadBacklog()).resolves.toEqual({
      count: 3,
      oldestCreatedAt: new Date('2026-07-20T00:00:00.000Z')
    })
  })

  it('一个并行分支先失败时，等待其他分支 settle 后才释放全局锁', async () => {
    let resolveAccounts
    let lockReleased = false
    prisma.$queryRaw.mockRejectedValueOnce(new Error('clock unavailable'))
    accountCleanup.cleanupAccountTombstones.mockReturnValueOnce(new Promise((resolve) => {
      resolveAccounts = resolve
    }))
    jobLock.withCleanupJobLock.mockImplementationOnce(async (work) => {
      try {
        return { acquired: true, value: await work() }
      } finally {
        lockReleased = true
      }
    })

    const running = runCleanup()
    await vi.waitFor(() => expect(accountCleanup.cleanupAccountTombstones).toHaveBeenCalledOnce())
    expect(lockReleased).toBe(false)
    resolveAccounts({ scanned: 0, finalized: 0, pending: 0, failed: 0 })
    await expect(running).rejects.toBeInstanceOf(AggregateError)
    expect(lockReleased).toBe(true)
  })

  it('全局 job lock 已被占用时整轮跳过', async () => {
    jobLock.withCleanupJobLock.mockResolvedValueOnce({ acquired: false, value: null })

    await expect(runCleanup()).resolves.toEqual({
      skipped: true,
      media: null,
      accounts: null,
      staged: null
    })
    expect(prisma.mediaAsset.findMany).not.toHaveBeenCalled()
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
    expect(JSON.stringify(log.mock.calls)).not.toContain('minioadmin')
    log.mockRestore()
  })
})
