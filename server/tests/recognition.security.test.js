import { beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  recognitionTask: {
    findUnique: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn()
  },
  mediaAsset: {
    findFirst: vi.fn(),
    updateMany: vi.fn()
  },
  birdSpecies: {
    findUnique: vi.fn()
  },
  observation: {
    findFirst: vi.fn(),
    create: vi.fn(),
    findUnique: vi.fn()
  },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(async (fn) => fn(prisma))
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/config/index.js', () => ({
  default: { ai: { enabled: true, maxQueue: 100 } }
}))
vi.mock('../src/modules/media/media.service.js', () => ({
  RECOGNITION_TASK_PURPOSE: 'recognition-task',
  serializeMedia: vi.fn((media) => ({ id: media.id, purpose: media.purpose }))
}))

import { confirm, create, retry } from '../src/modules/recognition/recognition.service.js'

const future = () => new Date(Date.now() + 60_000)

function recognitionMedia(overrides = {}) {
  return {
    id: 11,
    userId: 7,
    type: 'image',
    purpose: 'recognition-task',
    mimeType: 'image/jpeg',
    size: 128,
    expiresAt: future(),
    observationId: null,
    postId: null,
    ...overrides
  }
}

function succeededTask(overrides = {}) {
  return {
    id: 'task-1',
    userId: 7,
    mediaId: 11,
    observationId: null,
    status: 'succeeded',
    expiresAt: future(),
    candidates: [],
    media: recognitionMedia(),
    ...overrides
  }
}

describe('识别媒体状态机', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prisma.recognitionTask.findUnique.mockResolvedValue(null)
    prisma.recognitionTask.count.mockResolvedValue(0)
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 1 })
    prisma.recognitionTask.updateMany.mockResolvedValue({ count: 1 })
    prisma.$queryRaw.mockResolvedValue([{
      id: 7,
      publicIdKey: 'birdora-7',
      passwordHash: 'hash',
      avatarMediaId: null
    }])
  })

  it('创建任务只接受本人未过期、未绑定的 recognition JPEG 草稿', async () => {
    const media = recognitionMedia({ purpose: 'recognition' })
    prisma.mediaAsset.findFirst.mockResolvedValue(media)
    prisma.recognitionTask.create.mockResolvedValue({
      ...succeededTask({ status: 'pending' }),
      media: recognitionMedia({ purpose: 'recognition-task' })
    })

    const result = await create(7, { mediaId: 11 })

    expect(prisma.mediaAsset.findFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({
        id: 11,
        userId: 7,
        purpose: { in: ['recognition'] },
        expiresAt: { gt: expect.any(Date) },
        observationId: null,
        postId: null,
        avatarFor: null
      })
    })
    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({ purpose: { in: ['recognition'] } }),
      data: { purpose: 'recognition-task' }
    })
    expect(result.media.purpose).toBe('recognition-task')
  })

  it.each([
    [{ mediaId: '11' }],
    [{ mediaId: 0 }],
    [{ mediaId: 11, observationId: 2 }]
  ])('创建任务严格拒绝非法输入 %#', async (input) => {
    await expect(create(7, input)).rejects.toMatchObject({
      message: '识别图片参数不正确',
      status: 400
    })
    expect(prisma.mediaAsset.findFirst).not.toHaveBeenCalled()
  })

  it('用途错误、已绑定或过期媒体无法创建任务', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue(null)

    await expect(create(7, { mediaId: 11 })).rejects.toMatchObject({
      message: '识别图片不存在或已过期',
      status: 404
    })
    expect(prisma.recognitionTask.create).not.toHaveBeenCalled()
  })

  it('已有未完成任务也会重新校验媒体未过期且不在待删除状态', async () => {
    prisma.recognitionTask.findUnique.mockResolvedValue(succeededTask({
      status: 'pending',
      media: recognitionMedia({ purpose: 'expiry-delete-pending' })
    }))

    await expect(create(7, { mediaId: 11 })).rejects.toMatchObject({
      message: '识别图片已过期或不可用',
      status: 409
    })
  })

  it('手动重试在同一全局队列锁内检查容量并单调增加总重试次数', async () => {
    const failed = succeededTask({ status: 'failed', retryCount: 1 })
    const pending = succeededTask({ status: 'pending', retryCount: 2 })
    prisma.recognitionTask.findUnique
      .mockResolvedValueOnce(failed)
      .mockResolvedValueOnce(failed)
      .mockResolvedValueOnce(pending)
    prisma.recognitionTask.count.mockResolvedValue(0)

    const result = await retry(7, 'task-1')

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2)
    expect(prisma.recognitionTask.count).toHaveBeenCalledWith({
      where: { status: { in: ['pending', 'processing'] } }
    })
    expect(prisma.recognitionTask.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'task-1',
        userId: 7,
        status: 'failed',
        retryCount: { lt: 2 },
        observationId: null,
        expiresAt: { gt: expect.any(Date) }
      },
      data: {
        status: 'pending',
        failureCode: null,
        startedAt: null,
        completedAt: null,
        retryCount: { increment: 1 }
      }
    })
    expect(result.status).toBe('pending')
  })

  it('手动重试次数耗尽或全局队列已满时拒绝重新入队', async () => {
    prisma.recognitionTask.findUnique.mockResolvedValue(succeededTask({
      status: 'failed',
      retryCount: 2
    }))
    await expect(retry(7, 'task-1')).rejects.toMatchObject({
      message: '识别重试次数已用完',
      status: 409
    })
    expect(prisma.recognitionTask.updateMany).not.toHaveBeenCalled()

    const failed = succeededTask({ status: 'failed', retryCount: 1 })
    prisma.recognitionTask.findUnique.mockResolvedValue(failed)
    prisma.recognitionTask.count.mockResolvedValue(100)
    await expect(retry(7, 'task-1')).rejects.toMatchObject({
      message: '识别服务繁忙，请稍后再试',
      status: 503
    })
  })

  it('清理或并发请求先占用媒体时，条件更新计数阻止创建', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue(recognitionMedia({ purpose: 'recognition' }))
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 0 })

    await expect(create(7, { mediaId: 11 })).rejects.toMatchObject({ status: 409 })
    expect(prisma.recognitionTask.create).not.toHaveBeenCalled()
  })

  it('在事务级全局锁内原子检查用户频率和全局队列上限', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue(recognitionMedia({ purpose: 'recognition' }))
    prisma.recognitionTask.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(0)

    await expect(create(7, { mediaId: 11 })).rejects.toMatchObject({
      message: '操作过于频繁，请稍后再试',
      status: 429
    })

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2)
    expect(prisma.recognitionTask.count).toHaveBeenCalledTimes(2)
    expect(prisma.mediaAsset.updateMany).not.toHaveBeenCalled()
    expect(prisma.recognitionTask.create).not.toHaveBeenCalled()
  })

  it('确认时先条件声明任务和媒体，再原子绑定日记', async () => {
    const task = succeededTask()
    prisma.recognitionTask.findUnique.mockResolvedValue(task)
    prisma.birdSpecies.findUnique.mockResolvedValue({ id: 3, comName: '普通翠鸟' })
    prisma.observation.create.mockResolvedValue({ id: 21 })
    prisma.observation.findUnique.mockResolvedValue({
      id: 21,
      userId: 7,
      source: 'ai',
      mediaAssets: [recognitionMedia({ purpose: 'observation', observationId: 21 })]
    })

    const result = await confirm(7, 'task-1', { speciesId: 3 })

    expect(prisma.recognitionTask.updateMany.mock.calls[0][0]).toEqual({
      where: {
        id: 'task-1',
        userId: 7,
        status: 'succeeded',
        observationId: null,
        expiresAt: { gt: expect.any(Date) }
      },
      data: { status: 'confirming' }
    })
    expect(prisma.mediaAsset.updateMany.mock.calls[0][0]).toEqual({
      where: expect.objectContaining({
        id: 11,
        userId: 7,
        purpose: { in: ['recognition-task', 'recognition'] },
        expiresAt: { gt: expect.any(Date) },
        observationId: null
      }),
      data: { purpose: 'recognition-confirming' }
    })
    expect(prisma.mediaAsset.updateMany.mock.calls[1][0]).toEqual({
      where: expect.objectContaining({ id: 11, purpose: 'recognition-confirming' }),
      data: { observationId: 21, purpose: 'observation', expiresAt: null }
    })
    expect(result.source).toBe('ai')
  })

  it('确认时媒体已被 cleanup 或其他请求占用则整个事务失败', async () => {
    prisma.recognitionTask.findUnique.mockResolvedValue(succeededTask())
    prisma.birdSpecies.findUnique.mockResolvedValue({ id: 3, comName: '普通翠鸟' })
    prisma.mediaAsset.updateMany.mockResolvedValueOnce({ count: 0 })

    await expect(confirm(7, 'task-1', { speciesId: 3 })).rejects.toMatchObject({
      message: '识别图片已过期或不可用',
      status: 409
    })
    expect(prisma.observation.create).not.toHaveBeenCalled()
  })

  it('确认拒绝过期、待删除媒体和多余字段', async () => {
    await expect(confirm(7, 'task-1', { speciesId: 3, status: 'confirmed' }))
      .rejects.toMatchObject({ message: '鸟种参数不正确', status: 400 })

    prisma.recognitionTask.findUnique.mockResolvedValue(succeededTask({
      media: recognitionMedia({ purpose: 'expiry-delete-pending' })
    }))
    await expect(confirm(7, 'task-1', { speciesId: 3 }))
      .rejects.toMatchObject({ message: '识别图片不可用', status: 409 })

    prisma.recognitionTask.findUnique.mockResolvedValue(succeededTask({ expiresAt: new Date(0) }))
    await expect(confirm(7, 'task-1', { speciesId: 3 }))
      .rejects.toMatchObject({ message: '识别任务已过期', status: 410 })
  })

  it('已确认任务只返回本人现存日记，保持幂等', async () => {
    const task = succeededTask({ observationId: 21, status: 'confirmed' })
    prisma.recognitionTask.findUnique.mockResolvedValue(task)
    prisma.observation.findFirst.mockResolvedValue({ id: 21, userId: 7, mediaAssets: [] })

    const result = await confirm(7, 'task-1', { speciesId: 3 })

    expect(result.id).toBe(21)
    expect(prisma.observation.create).not.toHaveBeenCalled()
    expect(prisma.observation.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 21, userId: 7 }
    }))
  })
})
