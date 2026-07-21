import { beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => {
  const deleteMany = () => vi.fn().mockResolvedValue({ count: 1 })
  const client = {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn()
    },
    recognitionTask: { deleteMany: deleteMany() },
    reviewTask: { deleteMany: deleteMany() },
    userAchievement: { deleteMany: deleteMany() },
    favorite: { deleteMany: deleteMany() },
    device: { deleteMany: deleteMany() },
    message: { deleteMany: deleteMany() },
    post: { findMany: vi.fn(), deleteMany: deleteMany() },
    observation: { findMany: vi.fn(), deleteMany: deleteMany() },
    mediaAsset: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
      count: vi.fn()
    },
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn()
  }
  client.$transaction = vi.fn(async (fn) => fn(client))
  return client
})

const password = vi.hoisted(() => ({ verifyPassword: vi.fn() }))
const config = vi.hoisted(() => ({ minio: { erasureVerified: false } }))
const media = vi.hoisted(() => ({
  ACCOUNT_DELETE_PENDING_PURPOSE: 'account-delete-pending',
  AVATAR_DELETE_PENDING_PURPOSE: 'avatar-delete-pending',
  MEDIA_UPLOAD_STAGED_PURPOSE: 'upload-staged',
  purgePendingMedia: vi.fn()
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/config/index.js', () => ({ default: config }))
vi.mock('../src/utils/password.js', () => password)
vi.mock('../src/modules/media/media.service.js', () => media)

import { deleteAccount } from '../src/modules/user/user.service.js'
import {
  ACCOUNT_TOMBSTONE_PREFIX,
  cleanupAccountTombstones
} from '../src/modules/user/accountDeletion.cleanup.js'

const databaseNow = new Date('2026-07-22T00:00:00.000Z')
const activeUser = {
  id: 7,
  publicIdKey: 'birdora-7',
  passwordHash: 'hash',
  avatarMediaId: 32,
  databaseNow
}
const tombstoneUser = {
  id: 7,
  publicIdKey: '__birdora_account_deleted__:7:nonce',
  passwordHash: null,
  avatarMediaId: null,
  databaseNow
}

describe('账号删除持久化 tombstone', () => {
  const ownedMedia = [
    {
      id: 31,
      userId: 7,
      objectKey: '7/diary/31.jpg',
      purpose: 'observation',
      expiresAt: null
    },
    {
      id: 32,
      userId: 7,
      objectKey: '7/avatar-draft/32.jpg',
      purpose: 'avatar-draft',
      expiresAt: databaseNow
    }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    config.minio.erasureVerified = false
    prisma.$transaction.mockImplementation(async (fn) => fn(prisma))
    prisma.$executeRaw.mockResolvedValue(1)
    prisma.user.findUnique.mockResolvedValue({ passwordHash: 'hash' })
    prisma.user.findMany.mockResolvedValue([])
    prisma.user.update.mockResolvedValue({ id: 7 })
    prisma.user.deleteMany.mockResolvedValue({ count: 1 })
    prisma.observation.findMany.mockResolvedValue([])
    prisma.post.findMany.mockResolvedValue([])
    prisma.mediaAsset.findMany.mockResolvedValue(ownedMedia)
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: ownedMedia.length })
    prisma.mediaAsset.count.mockResolvedValue(ownedMedia.length)
    prisma.$queryRaw.mockResolvedValueOnce([activeUser]).mockResolvedValue([tombstoneUser])
    password.verifyPassword.mockResolvedValue(true)
    media.purgePendingMedia.mockResolvedValue({ removed: 0, failed: 2 })
  })

  it('删除 API 只提交身份 tombstone，不在请求内串行执行对象 I/O', async () => {
    const result = await deleteAccount(7, { password: 'correct' })

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: { userId: 7, id: { in: [31, 32] } },
      data: {
        observationId: null,
        postId: null,
        purpose: 'account-delete-pending',
        expiresAt: databaseNow
      }
    })
    const scrub = prisma.user.update.mock.calls
      .map(([call]) => call.data)
      .find((data) => data.publicIdKey)
    expect(scrub.publicIdKey).toMatch(/^__birdora_account_deleted__:7:/)
    expect(scrub).toMatchObject({
      email: null,
      phone: null,
      passwordHash: null,
      wxOpenid: null,
      nickname: null,
      avatarUrl: null,
      signature: null
    })
    expect(media.purgePendingMedia).not.toHaveBeenCalled()
    expect(prisma.user.deleteMany).not.toHaveBeenCalled()
    expect(result).toEqual({
      deletionAccepted: true,
      deleted: false,
      cleanupPending: true,
      mediaCleanupPending: 2,
      storageErasureComplete: false
    })
  })

  it('版本历史未验证时 cron 保留 tombstone 和全部媒体指针', async () => {
    prisma.user.findMany.mockResolvedValue([{ id: 7 }])
    prisma.$queryRaw.mockReset().mockResolvedValue([tombstoneUser])

    const result = await cleanupAccountTombstones({ take: 1 })

    expect(media.purgePendingMedia).not.toHaveBeenCalled()
    expect(prisma.user.deleteMany).not.toHaveBeenCalled()
    expect(result).toEqual({
      scanned: 1,
      finalized: 0,
      pending: 2,
      failed: 0,
      budgetExhausted: false
    })
  })

  it('版本擦除已验证后，预算化 cron 才能物理删除匿名账号', async () => {
    config.minio.erasureVerified = true
    prisma.user.findMany.mockResolvedValue([{ id: 7 }])
    prisma.$queryRaw.mockReset().mockResolvedValue([tombstoneUser])
    prisma.mediaAsset.count.mockResolvedValue(0)
    media.purgePendingMedia.mockResolvedValue({ removed: 2, failed: 0 })

    const result = await cleanupAccountTombstones({ take: 1 })

    expect(media.purgePendingMedia).toHaveBeenCalledWith(
      ownedMedia,
      'account-delete-pending',
      expect.objectContaining({ maxItems: 5, deadlineAt: expect.any(Number) })
    )
    expect(prisma.user.deleteMany).toHaveBeenCalledWith({
      where: { id: 7, publicIdKey: { startsWith: ACCOUNT_TOMBSTONE_PREFIX } }
    })
    expect(result).toEqual({
      scanned: 1,
      finalized: 1,
      pending: 0,
      failed: 0,
      budgetExhausted: false
    })
  })

  it('永久失败 tombstone 已独立 touch，下一轮不会继续饿死更高 ID', async () => {
    config.minio.erasureVerified = true
    prisma.user.findMany
      .mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      .mockResolvedValueOnce([{ id: 3 }])
    prisma.$transaction
      .mockRejectedValueOnce(new Error('corrupt tombstone'))
      .mockImplementation(async (run) => run(prisma))
    prisma.$queryRaw.mockReset().mockResolvedValue([tombstoneUser])
    prisma.mediaAsset.count.mockResolvedValue(0)
    media.purgePendingMedia.mockResolvedValue({ removed: 2, failed: 0 })
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const first = await cleanupAccountTombstones({ take: 2 })
    const second = await cleanupAccountTombstones({ take: 2 })

    expect(prisma.user.findMany).toHaveBeenCalledTimes(2)
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(3)
    expect(first).toEqual({
      scanned: 2,
      finalized: 1,
      pending: 0,
      failed: 1,
      budgetExhausted: false
    })
    expect(second).toEqual({
      scanned: 1,
      finalized: 1,
      pending: 0,
      failed: 0,
      budgetExhausted: false
    })
    expect(log).toHaveBeenCalledWith(
      '[ACCOUNT_TOMBSTONE_CLEANUP_FAILED]',
      { userId: 1, name: 'Error' }
    )
    log.mockRestore()
  })

  it('注销永久保留任意 age 的 staged writer marker', async () => {
    const staged = {
      id: 33,
      userId: 7,
      objectKey: '7/diary-draft/staged.jpg',
      purpose: 'upload-staged',
      expiresAt: new Date('2020-01-01T00:00:00.000Z')
    }
    prisma.mediaAsset.findMany.mockResolvedValue([ownedMedia[0], staged])
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 1 })
    prisma.mediaAsset.count.mockResolvedValue(1)

    const result = await deleteAccount(7, { password: 'correct' })

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 7, id: { in: [31] } }
    }))
    expect(media.purgePendingMedia).not.toHaveBeenCalled()
    expect(result).toMatchObject({
      deleted: false,
      mediaCleanupPending: 1,
      storageErasureComplete: false
    })
  })

  it('注销会清除历史跨租户引用，但不删除其他用户媒体或对象', async () => {
    prisma.observation.findMany.mockResolvedValue([{ id: 101 }])
    prisma.post.findMany.mockResolvedValue([{ id: 201 }])

    await deleteAccount(7, { password: 'correct' })

    expect(prisma.reviewTask.deleteMany).toHaveBeenCalledWith({
      where: { OR: [{ userId: 7 }, { observationId: { in: [101] } }] }
    })
    expect(prisma.recognitionTask.deleteMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { userId: 7 },
          { observationId: { in: [101] } },
          { mediaId: { in: [31, 32] } }
        ]
      }
    })
    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: { userId: { not: 7 }, observationId: { in: [101] } },
      data: { observationId: null }
    })
    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: { userId: { not: 7 }, postId: { in: [201] } },
      data: { postId: null }
    })
    expect(media.purgePendingMedia).not.toHaveBeenCalled()
  })

  it('身份 tombstone 已提交后即使 pending 计数失败也返回已受理', async () => {
    prisma.mediaAsset.count.mockRejectedValueOnce(new Error('database temporarily unavailable'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await deleteAccount(7, { password: 'correct' })

    expect(result).toMatchObject({
      deletionAccepted: true,
      deleted: false,
      mediaCleanupPending: null,
      storageErasureComplete: false
    })
    expect(log).toHaveBeenCalledWith(
      '[ACCOUNT_TOMBSTONE_COUNT_DEFERRED]',
      { name: 'Error' }
    )
    log.mockRestore()
  })

  it('并发重复注销看到 tombstone 时不会再次改写身份或误报擦除', async () => {
    prisma.$queryRaw.mockReset().mockResolvedValue([tombstoneUser])
    prisma.mediaAsset.count.mockResolvedValue(0)

    const result = await deleteAccount(7, { password: 'correct' })

    const identityWrites = prisma.user.update.mock.calls
      .map(([call]) => call.data)
      .filter((data) => data.publicIdKey)
    expect(identityWrites).toHaveLength(0)
    expect(result).toMatchObject({ deleted: false, storageErasureComplete: false })
  })

  it('密码错误时不进入删除事务', async () => {
    password.verifyPassword.mockResolvedValue(false)

    await expect(deleteAccount(7, { password: 'wrong' }))
      .rejects.toMatchObject({ message: '密码不正确', status: 400 })
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
})
