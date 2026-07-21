import { beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  observation: { findFirst: vi.fn() },
  reviewTask: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    updateMany: vi.fn()
  },
  $queryRaw: vi.fn(),
  $transaction: vi.fn()
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))

import { create, update } from '../src/modules/observation/reviewTask.service.js'

describe('私人复盘待办租户边界', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prisma.$transaction.mockImplementation(async (run) => run(prisma))
    prisma.$queryRaw.mockResolvedValue([{
      id: 7,
      publicIdKey: 'birdora-7',
      passwordHash: 'hash',
      avatarMediaId: null
    }])
    prisma.observation.findFirst.mockResolvedValue({ id: 31 })
    prisma.reviewTask.create.mockImplementation(async ({ data }) => ({ id: 41, ...data }))
    prisma.reviewTask.updateMany.mockResolvedValue({ count: 1 })
    prisma.reviewTask.findUnique.mockResolvedValue({ id: 41, userId: 7, title: '已更新' })
  })

  it('创建时锁定活动用户并只允许引用本人的私人日记', async () => {
    const result = await create(7, { title: '  核对鸟种  ', observationId: 31 })

    expect(prisma.observation.findFirst).toHaveBeenCalledWith({
      where: { id: 31, userId: 7 },
      select: { id: true }
    })
    expect(prisma.reviewTask.create).toHaveBeenCalledWith({
      data: { userId: 7, title: '核对鸟种', observationId: 31 }
    })
    expect(result).toMatchObject({ userId: 7, observationId: 31 })
  })

  it('其他用户的 observationId 与非法/多余字段都统一拒绝', async () => {
    prisma.observation.findFirst.mockResolvedValue(null)
    await expect(create(7, { title: '越权引用', observationId: 99 }))
      .rejects.toMatchObject({ message: '观测记录不存在', status: 404 })
    await expect(create(7, { title: '非法', observationId: '99' }))
      .rejects.toMatchObject({ message: '待办内容格式不正确', status: 400 })
    await expect(create(7, { title: '非法', admin: true }))
      .rejects.toMatchObject({ message: '待办内容格式不正确', status: 400 })
    expect(prisma.reviewTask.create).not.toHaveBeenCalled()
  })

  it('更新使用 userId 条件写，不允许跨租户或宽松布尔转换', async () => {
    prisma.reviewTask.updateMany.mockResolvedValueOnce({ count: 0 })
    await expect(update(7, 41, { done: true }))
      .rejects.toMatchObject({ message: '待办不存在', status: 404 })
    expect(prisma.reviewTask.updateMany).toHaveBeenCalledWith({
      where: { id: 41, userId: 7 },
      data: { done: true }
    })

    await expect(update(7, 41, { done: 1 }))
      .rejects.toMatchObject({ message: '待办修改内容格式不正确', status: 400 })
  })
})
