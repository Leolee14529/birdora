import { beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  observation: {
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
    updateMany: vi.fn()
  },
  $transaction: vi.fn(async (fn) => fn(prisma))
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))

import { remove } from '../src/modules/observation/observation.service.js'

describe('观测记录服务', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('删除记录前清理关联引用，避免外键失败', async () => {
    prisma.observation.findUnique.mockResolvedValue({ id: 7, userId: 1 })

    const result = await remove(1, '7')

    expect(result).toEqual({ id: 7 })
    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(prisma.reviewTask.deleteMany).toHaveBeenCalledWith({ where: { userId: 1, observationId: 7 } })
    expect(prisma.recognitionTask.deleteMany).toHaveBeenCalledWith({ where: { userId: 1, observationId: 7 } })
    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: { userId: 1, observationId: 7 },
      data: { observationId: null }
    })
    expect(prisma.observation.delete).toHaveBeenCalledWith({ where: { id: 7 } })
    expect(prisma.reviewTask.deleteMany.mock.invocationCallOrder[0])
      .toBeLessThan(prisma.observation.delete.mock.invocationCallOrder[0])
    expect(prisma.recognitionTask.deleteMany.mock.invocationCallOrder[0])
      .toBeLessThan(prisma.observation.delete.mock.invocationCallOrder[0])
    expect(prisma.mediaAsset.updateMany.mock.invocationCallOrder[0])
      .toBeLessThan(prisma.observation.delete.mock.invocationCallOrder[0])
  })

  it('不是当前用户的记录不执行删除', async () => {
    prisma.observation.findUnique.mockResolvedValue({ id: 7, userId: 2 })

    await expect(remove(1, '7')).rejects.toMatchObject({ message: '记录不存在', status: 404 })
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
})
