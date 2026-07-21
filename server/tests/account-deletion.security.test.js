import { beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => {
  const deleteMany = () => vi.fn().mockResolvedValue({ count: 1 })
  const client = {
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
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
    $queryRaw: vi.fn()
  }
  client.$transaction = vi.fn(async (fn) => fn(client))
  return client
})

const password = vi.hoisted(() => ({ verifyPassword: vi.fn() }))
const media = vi.hoisted(() => ({
  ACCOUNT_DELETE_PENDING_PURPOSE: 'account-delete-pending',
  AVATAR_DELETE_PENDING_PURPOSE: 'avatar-delete-pending',
  MEDIA_UPLOAD_STAGED_PURPOSE: 'upload-staged',
  purgePendingMedia: vi.fn()
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/utils/password.js', () => password)
vi.mock('../src/modules/media/media.service.js', () => media)

import { deleteAccount } from '../src/modules/user/user.service.js'
import {
  ACCOUNT_TOMBSTONE_PREFIX,
  cleanupAccountTombstones
} from '../src/modules/user/accountDeletion.cleanup.js'

describe('账号删除持久化 tombstone', () => {
  const ownedMedia = [
    { id: 31, userId: 7, objectKey: '7/diary/31.jpg' },
    { id: 32, userId: 7, objectKey: '7/avatar-draft/32.jpg' }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    prisma.user.findUnique.mockResolvedValue({ passwordHash: 'hash' })
    prisma.observation.findMany.mockResolvedValue([])
    prisma.post.findMany.mockResolvedValue([])
    prisma.mediaAsset.findMany.mockResolvedValue(ownedMedia)
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: ownedMedia.length })
    prisma.user.findFirst.mockResolvedValue({ id: 7, mediaAssets: ownedMedia })
    prisma.user.update.mockResolvedValue({ id: 7 })
    prisma.user.deleteMany.mockResolvedValue({ count: 1 })
    prisma.$queryRaw
      .mockResolvedValueOnce([{
        id: 7,
        publicIdKey: 'birdora-7',
        passwordHash: 'hash',
        avatarMediaId: 32
      }])
      .mockResolvedValue([{
        id: 7,
        publicIdKey: '__birdora_account_deleted__:7:nonce',
        passwordHash: null,
        avatarMediaId: null
      }])
    password.verifyPassword.mockResolvedValue(true)
    media.purgePendingMedia.mockResolvedValue({ removed: 0, failed: 2 })
    prisma.mediaAsset.count.mockResolvedValue(2)
  })

  it('MinIO 失败时先撤销身份并保留全部对象指针供重试', async () => {
    const result = await deleteAccount(7, { password: 'correct' })

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: { userId: 7, id: { in: [31, 32] } },
      data: {
        observationId: null,
        postId: null,
        purpose: 'account-delete-pending',
        expiresAt: expect.any(Date)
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
    expect(media.purgePendingMedia).toHaveBeenCalledWith(ownedMedia, 'account-delete-pending')
    expect(prisma.user.deleteMany).not.toHaveBeenCalled()
    expect(result).toEqual({
      deletionAccepted: true,
      deleted: false,
      cleanupPending: true,
      mediaCleanupPending: 2,
      storageErasureComplete: false
    })
  })

  it('只有对象和媒体行全部删除后才物理删除匿名账号', async () => {
    media.purgePendingMedia.mockResolvedValue({ removed: 2, failed: 0 })
    prisma.mediaAsset.count.mockResolvedValue(0)

    const result = await deleteAccount(7, { password: 'correct' })

    expect(prisma.user.deleteMany).toHaveBeenCalledWith({
      where: { id: 7, publicIdKey: { startsWith: ACCOUNT_TOMBSTONE_PREFIX } }
    })
    expect(result).toEqual({
      deletionAccepted: true,
      deleted: true,
      cleanupPending: false,
      mediaCleanupPending: 0,
      storageErasureComplete: true
    })
  })

  it('持久化定时清理能在重启后重试 tombstone', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 7 })
    prisma.user.findMany.mockResolvedValue([{ id: 7 }])
    prisma.$queryRaw.mockReset().mockResolvedValue([{
      id: 7,
      publicIdKey: '__birdora_account_deleted__:7:nonce',
      passwordHash: null,
      avatarMediaId: null
    }])
    media.purgePendingMedia.mockResolvedValue({ removed: 2, failed: 0 })
    prisma.mediaAsset.count.mockResolvedValue(0)

    const result = await cleanupAccountTombstones()

    expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        publicIdKey: { startsWith: ACCOUNT_TOMBSTONE_PREFIX },
        id: { gt: 0, lte: 7 }
      }
    }))
    expect(result).toEqual({ scanned: 1, finalized: 1, pending: 0, failed: 0 })
  })

  it('cron 用 keyset 扫过全部既有 tombstone，单用户异常不阻塞更高 ID', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 3 })
    prisma.user.findMany
      .mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      .mockResolvedValueOnce([{ id: 3 }])
    prisma.$transaction
      .mockRejectedValueOnce(new Error('corrupt tombstone'))
      .mockImplementation(async (run) => run(prisma))
    prisma.$queryRaw.mockReset().mockResolvedValue([{
      id: 2,
      publicIdKey: '__birdora_account_deleted__:2:nonce',
      passwordHash: null,
      avatarMediaId: null
    }])
    media.purgePendingMedia.mockResolvedValue({ removed: 2, failed: 0 })
    prisma.mediaAsset.count.mockResolvedValue(0)
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await cleanupAccountTombstones({ take: 2 })

    expect(prisma.user.findMany).toHaveBeenCalledTimes(2)
    expect(prisma.user.findMany.mock.calls[1][0].where.id).toEqual({ gt: 2, lte: 3 })
    expect(result).toEqual({ scanned: 3, finalized: 2, pending: 0, failed: 1 })
    expect(log).toHaveBeenCalledWith(
      '[ACCOUNT_TOMBSTONE_CLEANUP_FAILED]',
      { userId: 1, name: 'Error' }
    )
    log.mockRestore()
  })

  it('并发重复注销在获得行锁后看到 tombstone，不会再次改写身份', async () => {
    prisma.$queryRaw.mockReset().mockResolvedValue([{
      id: 7,
      publicIdKey: '__birdora_account_deleted__:7:other-request',
      passwordHash: null,
      avatarMediaId: null
    }])
    media.purgePendingMedia.mockResolvedValue({ removed: 2, failed: 0 })
    prisma.mediaAsset.count.mockResolvedValue(0)

    const result = await deleteAccount(7, { password: 'correct' })

    const identityWrites = prisma.user.update.mock.calls
      .map(([call]) => call.data)
      .filter((data) => data.publicIdKey)
    expect(identityWrites).toHaveLength(0)
    expect(result.storageErasureComplete).toBe(true)
  })

  it('身份 tombstone 已提交后即使即时 purge 查库失败也返回已受理并交给 cron', async () => {
    const runTransaction = async (fn) => fn(prisma)
    prisma.$transaction
      .mockImplementationOnce(runTransaction)
      .mockRejectedValueOnce(new Error('database temporarily unavailable'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await deleteAccount(7, { password: 'correct' })

    expect(result).toEqual({
      deletionAccepted: true,
      deleted: false,
      cleanupPending: true,
      mediaCleanupPending: null,
      storageErasureComplete: false
    })
    expect(log).toHaveBeenCalledWith(
      '[ACCOUNT_TOMBSTONE_PURGE_DEFERRED]',
      { name: 'Error' }
    )
    log.mockRestore()
  })

  it('注销保留租约未过期的 staged 上传，不提前删用户或丢对象指针', async () => {
    const staged = {
      id: 33,
      userId: 7,
      objectKey: '7/diary-draft/staged.jpg',
      purpose: 'upload-staged',
      expiresAt: new Date(Date.now() + 60_000)
    }
    prisma.mediaAsset.findMany.mockResolvedValue([ownedMedia[0], staged])
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 1 })
    media.purgePendingMedia.mockResolvedValue({ removed: 1, failed: 0 })
    prisma.mediaAsset.count.mockResolvedValue(1)

    const result = await deleteAccount(7, { password: 'correct' })

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 7, id: { in: [31] } }
    }))
    expect(media.purgePendingMedia).toHaveBeenCalledWith(
      [expect.objectContaining({ id: 31 })],
      'account-delete-pending'
    )
    expect(result).toMatchObject({
      deletionAccepted: true,
      deleted: false,
      cleanupPending: true,
      mediaCleanupPending: 1,
      storageErasureComplete: false
    })
  })

  it('注销会清除历史跨租户业务引用，但不删除其他用户的媒体对象', async () => {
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
    expect(media.purgePendingMedia).toHaveBeenCalledWith(ownedMedia, 'account-delete-pending')
  })

  it('密码错误时不进入删除事务', async () => {
    password.verifyPassword.mockResolvedValue(false)

    await expect(deleteAccount(7, { password: 'wrong' }))
      .rejects.toMatchObject({ message: '密码不正确', status: 400 })
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
})
