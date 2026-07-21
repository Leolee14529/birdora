import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  recognitionTask: {
    findFirst: vi.fn(),
    updateMany: vi.fn()
  },
  mediaAsset: { findUnique: vi.fn() },
  birdSpecies: { findMany: vi.fn() },
  $transaction: vi.fn(async (fn) => fn(prisma))
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
const assertProductionConfig = vi.hoisted(() => vi.fn())

vi.mock('../src/config/index.js', () => ({
  assertProductionConfig,
  default: {
    ai: {
      enabled: true,
      serviceUrl: 'http://127.0.0.1:1',
      modelVersion: 'test-model'
    }
  }
}))
const minio = vi.hoisted(() => ({
  minioClient: { getObject: vi.fn() },
  BUCKET: 'birdora-test',
  MINIO_REQUEST_TIMEOUT_MS: 60_000
}))

vi.mock('../src/db/minio.js', () => minio)

import { processOne, runWorkerCli } from '../src/modules/recognition/recognition.worker.js'

function validMedia(overrides = {}) {
  return {
    id: 31,
    userId: 7,
    objectKey: '7/recognition/safe.jpg',
    type: 'image',
    mimeType: 'image/jpeg',
    size: 128,
    purpose: 'recognition-task',
    expiresAt: new Date(Date.now() + 60_000),
    observationId: null,
    postId: null,
    ...overrides
  }
}

function finalTaskTransition() {
  return prisma.recognitionTask.updateMany.mock.calls
    .map(([call]) => call)
    .find((call) => call.where?.id === 'task-1' && call.where.status === 'processing')
}

describe('识别 worker 与账号/过期清理并发', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prisma.recognitionTask.findFirst.mockResolvedValue({
      id: 'task-1',
      userId: 7,
      mediaId: 31,
      status: 'pending',
      retryCount: 0,
      expiresAt: new Date(Date.now() + 60_000)
    })
    prisma.recognitionTask.updateMany.mockImplementation(async ({ where }) => ({
      count: where?.id === 'task-1' && where.status === 'pending' ? 1 : 0
    }))
    prisma.mediaAsset.findUnique.mockResolvedValue(null)
    prisma.birdSpecies.findMany.mockResolvedValue([])
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    process.exitCode = undefined
  })

  it('独立 worker 入口先执行生产配置校验且日志不回显异常消息', async () => {
    const execute = vi.fn()
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    assertProductionConfig.mockImplementationOnce(() => {
      const error = new Error('postgres://user:secret@example.invalid/db')
      error.code = 'CONFIG_INVALID'
      throw error
    })

    await runWorkerCli({ execute })

    expect(assertProductionConfig).toHaveBeenCalledOnce()
    expect(execute).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
    expect(log).toHaveBeenCalledWith('[RECOGNITION_WORKER_FAILED]', {
      name: 'Error',
      code: 'CONFIG_INVALID'
    })
    expect(JSON.stringify(log.mock.calls)).not.toContain('user:secret')
    log.mockRestore()
  })

  it('清理在推理期间删除 task 时，条件更新 count=0 按取消收敛而不抛 P2025', async () => {
    await expect(processOne()).resolves.toBe(true)

    expect(prisma.recognitionTask.updateMany).toHaveBeenCalledWith({
      where: { id: 'task-1', status: 'processing' },
      data: {
        status: 'failed',
        failureCode: 'INVALID_IMAGE',
        completedAt: expect.any(Date)
      }
    })
  })

  it.each([
    ['跨 owner', { userId: 8 }],
    ['已过期', { expiresAt: new Date(Date.now() - 1_000) }],
    ['未受信用途', { purpose: 'general' }]
  ])('在下载前拒绝%s的历史媒体', async (label, override) => {
    prisma.mediaAsset.findUnique.mockResolvedValue(validMedia(override))

    await expect(processOne()).resolves.toBe(true)

    expect(minio.minioClient.getObject).not.toHaveBeenCalled()
    expect(prisma.recognitionTask.updateMany).toHaveBeenCalledWith({
      where: { id: 'task-1', status: 'processing' },
      data: {
        status: 'failed',
        failureCode: 'INVALID_IMAGE',
        completedAt: expect.any(Date)
      }
    })
  })

  it('实际对象流超过 10MB 时主动 destroy 并按 INVALID_IMAGE 收敛', async () => {
    prisma.mediaAsset.findUnique.mockResolvedValue(validMedia())
    const oversized = Readable.from([
      Buffer.alloc(6 * 1024 * 1024),
      Buffer.alloc(5 * 1024 * 1024)
    ])
    const destroy = vi.spyOn(oversized, 'destroy')
    minio.minioClient.getObject.mockResolvedValue(oversized)

    await expect(processOne()).resolves.toBe(true)

    expect(destroy).toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
    expect(finalTaskTransition().data)
      .toMatchObject({ status: 'failed', failureCode: 'INVALID_IMAGE' })
  })

  it('AI 返回响应头后 body 停滞仍在 30 秒截止时间内中止', async () => {
    vi.useFakeTimers()
    prisma.mediaAsset.findUnique.mockResolvedValue(validMedia())
    minio.minioClient.getObject.mockResolvedValue(Readable.from([Buffer.from('jpeg')]))
    fetch.mockResolvedValue(new Response(new ReadableStream({ start() {} }), { status: 200 }))

    const processing = processOne()
    await vi.advanceTimersByTimeAsync(30_001)
    await expect(processing).resolves.toBe(true)

    expect(finalTaskTransition().data)
      .toMatchObject({ status: 'pending', failureCode: 'MODEL_TIMEOUT' })
  })

  it('有界且合法的 AI 响应仍能完成鸟种映射', async () => {
    prisma.mediaAsset.findUnique.mockResolvedValue(validMedia())
    minio.minioClient.getObject.mockResolvedValue(Readable.from([Buffer.from('jpeg')]))
    prisma.birdSpecies.findMany
      .mockResolvedValueOnce([{ aiClassIndex: 3 }])
      .mockResolvedValueOnce([{
        id: 88,
        aiClassIndex: 3,
        comName: '普通翠鸟',
        sciName: 'Alcedo atthis'
      }])
    fetch.mockResolvedValue(new Response(JSON.stringify({
      modelVersion: 'test-model',
      candidates: [{ classIndex: 3, confidence: 0.94 }]
    }), { status: 200 }))

    await expect(processOne()).resolves.toBe(true)

    expect(finalTaskTransition().data).toMatchObject({
      status: 'succeeded',
      candidates: [{
        rank: 1,
        speciesId: 88,
        comName: '普通翠鸟',
        sciName: 'Alcedo atthis',
        confidence: 0.94
      }],
      modelVersion: 'test-model'
    })
  })

  it.each([
    ['超大响应体', { candidates: [], padding: 'x'.repeat(300 * 1024) }],
    ['超过 10 个候选', {
      candidates: Array.from({ length: 11 }, (_, classIndex) => ({ classIndex, confidence: 0.5 }))
    }],
    ['非法置信度', { candidates: [{ classIndex: 1, confidence: 2 }] }]
  ])('拒绝%s且不进入鸟种映射', async (label, responseBody) => {
    prisma.mediaAsset.findUnique.mockResolvedValue(validMedia())
    minio.minioClient.getObject.mockResolvedValue(Readable.from([Buffer.from('jpeg')]))
    fetch.mockResolvedValue(new Response(JSON.stringify(responseBody), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    }))

    await expect(processOne()).resolves.toBe(true)

    expect(finalTaskTransition().data)
      .toMatchObject({ status: 'pending', failureCode: 'SERVICE_UNAVAILABLE' })
    expect(prisma.birdSpecies.findMany).toHaveBeenCalledTimes(1)
  })

  it('worker 重启会回收超时 processing，且只自动重排一次', async () => {
    prisma.recognitionTask.findFirst.mockResolvedValue(null)

    await expect(processOne()).resolves.toBe(false)

    expect(prisma.recognitionTask.updateMany).toHaveBeenCalledWith({
      where: {
        status: 'processing',
        startedAt: { lt: expect.any(Date) },
        expiresAt: { gt: expect.any(Date) },
        retryCount: { lt: 1 }
      },
      data: {
        status: 'pending',
        startedAt: null,
        failureCode: 'SERVICE_UNAVAILABLE',
        retryCount: { increment: 1 }
      }
    })
    expect(prisma.recognitionTask.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({ status: 'processing', retryCount: { gte: 1 } }),
      data: expect.objectContaining({ status: 'failed', failureCode: 'SERVICE_UNAVAILABLE' })
    })
  })
})
