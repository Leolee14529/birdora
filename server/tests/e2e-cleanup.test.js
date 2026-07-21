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
      findUnique: vi.fn().mockResolvedValue(user),
      update: vi.fn().mockResolvedValue(user),
      delete: vi.fn().mockResolvedValue(user)
    },
    recognitionTask: { deleteMany: deleteMany() },
    reviewTask: { deleteMany: deleteMany() },
    mediaAsset: { deleteMany: deleteMany() },
    userAchievement: { deleteMany: deleteMany() },
    favorite: { deleteMany: deleteMany() },
    device: { deleteMany: deleteMany() },
    message: { deleteMany: deleteMany() },
    post: { deleteMany: deleteMany() },
    observation: { deleteMany: deleteMany() }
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
    for (const model of [
      'recognitionTask',
      'reviewTask',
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
      tx.user.findUnique,
      tx.user.update,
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

  it('checks for residual users with one bounded query', async () => {
    const prisma = { user: { findMany: vi.fn().mockResolvedValue([]) } }
    await assertTestUsersAbsent(prisma, ['first@birdora.invalid', 'second@birdora.invalid'])
    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: { email: { in: ['first@birdora.invalid', 'second@birdora.invalid'] } },
      select: { id: true }
    })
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
