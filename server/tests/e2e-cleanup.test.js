import { describe, expect, it, vi } from 'vitest'
import {
  assertTestUsersAbsent,
  cleanupTestUsersAndDisconnect,
  removeAllTestUsers
} from './helpers/e2e-cleanup.js'

function createTransactionClient(user = { id: 42 }) {
  const deleteMany = () => vi.fn().mockResolvedValue({ count: 0 })
  return {
    user: {
      findFirst: vi.fn().mockResolvedValue(user),
      update: vi.fn().mockResolvedValue(user),
      delete: vi.fn().mockResolvedValue(user)
    },
    recognitionTask: { deleteMany: deleteMany() },
    reviewTask: { deleteMany: deleteMany() },
    mediaAsset: {
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      deleteMany: deleteMany()
    },
    userAchievement: { deleteMany: deleteMany() },
    favorite: { deleteMany: deleteMany() },
    device: { deleteMany: deleteMany() },
    message: { deleteMany: deleteMany() },
    post: { findMany: vi.fn().mockResolvedValue([]), deleteMany: deleteMany() },
    observation: { findMany: vi.fn().mockResolvedValue([]), deleteMany: deleteMany() }
  }
}

describe('database E2E cleanup', () => {
  it('removes every known dependency before deleting each test user', async () => {
    const tx = createTransactionClient()
    const prisma = {
      $transaction: vi.fn(async (callback) => callback(tx))
    }

    await removeAllTestUsers(prisma, ['first@birdora.invalid'])

    expect(tx.user.update).toHaveBeenCalledWith({ where: { id: 42 }, data: { avatarMediaId: null } })
    expect(tx.recognitionTask.deleteMany).toHaveBeenCalledWith({ where: { OR: [{ userId: 42 }] } })
    expect(tx.reviewTask.deleteMany).toHaveBeenCalledWith({ where: { OR: [{ userId: 42 }] } })
    for (const model of [
      'mediaAsset',
      'userAchievement',
      'favorite',
      'device',
      'message',
      'post',
      'observation'
    ]) {
      expect(tx[model].deleteMany).toHaveBeenCalledWith({ where: { userId: 42 } })
    }
    expect(tx.user.delete).toHaveBeenCalledWith({ where: { id: 42 } })

    const callsInExpectedOrder = [
      tx.user.findFirst,
      tx.user.update,
      tx.observation.findMany,
      tx.post.findMany,
      tx.mediaAsset.findMany,
      tx.recognitionTask.deleteMany,
      tx.reviewTask.deleteMany,
      tx.mediaAsset.deleteMany,
      tx.userAchievement.deleteMany,
      tx.favorite.deleteMany,
      tx.device.deleteMany,
      tx.message.deleteMany,
      tx.post.deleteMany,
      tx.observation.deleteMany,
      tx.user.delete
    ].map((mock) => mock.mock.invocationCallOrder[0])
    expect(callsInExpectedOrder).toEqual([...callsInExpectedOrder].sort((a, b) => a - b))
  })

  it('still attempts the second user when the first cleanup fails', async () => {
    const firstError = new Error('first cleanup failed')
    const prisma = {
      $transaction: vi.fn()
        .mockRejectedValueOnce(firstError)
        .mockResolvedValueOnce(undefined)
    }

    let thrown
    try {
      await removeAllTestUsers(prisma, ['first@birdora.invalid', 'second@birdora.invalid'])
    } catch (error) {
      thrown = error
    }

    expect(prisma.$transaction).toHaveBeenCalledTimes(2)
    expect(thrown).toBeInstanceOf(AggregateError)
    expect(thrown.errors).toEqual([firstError])
  })

  it('清理测试用户时也解除历史跨租户 observation/post 外键', async () => {
    const tx = createTransactionClient()
    tx.observation.findMany.mockResolvedValue([{ id: 51 }])
    tx.post.findMany.mockResolvedValue([{ id: 61 }])
    tx.mediaAsset.findMany.mockResolvedValue([{ id: 71 }])
    const prisma = { $transaction: vi.fn(async (callback) => callback(tx)) }

    await removeAllTestUsers(prisma, [{ userId: 42 }])

    expect(tx.recognitionTask.deleteMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { userId: 42 },
          { observationId: { in: [51] } },
          { mediaId: { in: [71] } }
        ]
      }
    })
    expect(tx.reviewTask.deleteMany).toHaveBeenCalledWith({
      where: { OR: [{ userId: 42 }, { observationId: { in: [51] } }] }
    })
    expect(tx.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: { userId: { not: 42 }, observationId: { in: [51] } },
      data: { observationId: null }
    })
    expect(tx.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: { userId: { not: 42 }, postId: { in: [61] } },
      data: { postId: null }
    })
  })

  it('checks for residual users with one bounded query', async () => {
    const prisma = { user: { findMany: vi.fn().mockResolvedValue([]) } }
    await assertTestUsersAbsent(prisma, [
      { email: 'first@birdora.invalid', userId: 41, publicIdKey: 'e2e-first' },
      { email: 'second@birdora.invalid', userId: 42, publicIdKey: 'e2e-second' }
    ])
    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { email: 'first@birdora.invalid' },
          { id: 41 },
          { publicIdKey: 'e2e-first' },
          { email: 'second@birdora.invalid' },
          { id: 42 },
          { publicIdKey: 'e2e-second' }
        ]
      },
      select: { id: true }
    })
  })

  it('邮箱已被 tombstone 清空时仍可用记录的 userId 定位并清理', async () => {
    const tx = createTransactionClient({ id: 42 })
    const prisma = { $transaction: vi.fn(async (callback) => callback(tx)) }

    await removeAllTestUsers(prisma, [{ email: 'gone@birdora.invalid', userId: 42 }])

    expect(tx.user.findFirst).toHaveBeenCalledWith({
      where: { OR: [{ email: 'gone@birdora.invalid' }, { id: 42 }] },
      select: { id: true }
    })
    expect(tx.user.delete).toHaveBeenCalledWith({ where: { id: 42 } })
  })

  it('reports cleanup, residual-user, and disconnect failures together', async () => {
    const cleanupError = new Error('cleanup failed')
    const disconnectError = new Error('disconnect failed')
    const prisma = {
      $transaction: vi.fn().mockRejectedValue(cleanupError),
      user: { findMany: vi.fn().mockResolvedValue([{ id: 42 }]) },
      $disconnect: vi.fn().mockRejectedValue(disconnectError)
    }

    let thrown
    try {
      await cleanupTestUsersAndDisconnect(prisma, ['first@birdora.invalid', 'second@birdora.invalid'])
    } catch (error) {
      thrown = error
    }

    expect(prisma.$transaction).toHaveBeenCalledTimes(2)
    expect(prisma.user.findMany).toHaveBeenCalledOnce()
    expect(prisma.$disconnect).toHaveBeenCalledOnce()
    expect(thrown).toBeInstanceOf(AggregateError)
    expect(thrown.errors).toHaveLength(3)
  })
})
