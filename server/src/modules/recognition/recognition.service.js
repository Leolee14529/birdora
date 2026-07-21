import { z } from 'zod'
import prisma from '../../db/prisma.js'
import config from '../../config/index.js'
import { AppError } from '../../utils/appError.js'
import {
  RECOGNITION_TASK_PURPOSE,
  serializeMedia
} from '../media/media.service.js'
import { serializeObservation } from '../observation/observation.service.js'
import { lockActiveUser } from '../user/accountState.js'

const RECOGNITION_CONFIRMING_PURPOSE = 'recognition-confirming'
const MAX_RETRY_COUNT = 2
const createSchema = z.object({ mediaId: z.number().int().positive() }).strict()
const confirmSchema = z.object({ speciesId: z.number().int().positive() }).strict()

function parseBody(schema, input, message) {
  const parsed = schema.safeParse(input)
  if (!parsed.success) throw new AppError(message, 400)
  return parsed.data
}

function view(task) {
  return {
    id: task.id,
    status: task.status,
    candidates: task.candidates || [],
    failureCode: task.failureCode,
    modelVersion: task.modelVersion,
    media: task.media ? serializeMedia(task.media) : undefined,
    observationId: task.observationId,
    expiresAt: task.expiresAt
  }
}

function usableRecognitionMediaWhere(userId, mediaId, now, purposes = ['recognition']) {
  return {
    id: mediaId,
    userId,
    type: 'image',
    mimeType: 'image/jpeg',
    size: { gt: 0 },
    purpose: { in: purposes },
    expiresAt: { gt: now },
    observationId: null,
    postId: null,
    avatarFor: null
  }
}

async function ownedTaskOr404(userId, id, client = prisma) {
  const task = await client.recognitionTask.findUnique({ where: { id }, include: { media: true } })
  if (!task || task.userId !== userId || task.media?.userId !== userId) {
    throw new AppError('识别任务不存在', 404)
  }
  return task
}

async function existingObservation(client, task) {
  if (!task.observationId) return null
  return client.observation.findFirst({
    where: { id: task.observationId, userId: task.userId },
    include: { species: true, mediaAssets: true }
  })
}

export async function create(userId, input) {
  if (!config.ai.enabled) throw new AppError('AI 识鸟服务升级中', 503)
  const { mediaId } = parseBody(createSchema, input, '识别图片参数不正确')

  const existing = await prisma.recognitionTask.findUnique({
    where: { mediaId },
    include: { media: true }
  })
  if (existing) {
    if (existing.userId !== userId || existing.media?.userId !== userId) {
      throw new AppError('识别图片不存在', 404)
    }
    const activeMedia = existing.media
      && ['recognition', RECOGNITION_TASK_PURPOSE].includes(existing.media.purpose)
      && existing.media.expiresAt > new Date()
      && !existing.media.observationId
      && !existing.media.postId
    if (existing.status !== 'confirmed' && !activeMedia) {
      throw new AppError('识别图片已过期或不可用', 409)
    }
    return view(existing)
  }

  const now = new Date()
  const media = await prisma.mediaAsset.findFirst({
    where: usableRecognitionMediaWhere(userId, mediaId, now)
  })
  if (!media) throw new AppError('识别图片不存在或已过期', 404)

  return prisma.$transaction(async (tx) => {
    // 全部用户共享一个短事务级 advisory lock，使“统计队列 + 入队”原子化；
    // 不持有到模型推理阶段。
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(424973211)`
    await lockActiveUser(tx, userId)
    const since = new Date(Date.now() - 10 * 60 * 1000)
    const [recent, queued] = await Promise.all([
      tx.recognitionTask.count({ where: { userId, createdAt: { gte: since } } }),
      tx.recognitionTask.count({ where: { status: { in: ['pending', 'processing'] } } })
    ])
    if (recent >= 10) throw new AppError('操作过于频繁，请稍后再试', 429)
    if (queued >= config.ai.maxQueue) throw new AppError('识别服务繁忙，请稍后再试', 503)

    const claimed = await tx.mediaAsset.updateMany({
      where: usableRecognitionMediaWhere(userId, mediaId, new Date()),
      data: { purpose: RECOGNITION_TASK_PURPOSE }
    })
    if (claimed.count !== 1) {
      const raced = await tx.recognitionTask.findUnique({
        where: { mediaId },
        include: { media: true }
      })
      if (raced?.userId === userId && raced.media?.userId === userId) return view(raced)
      throw new AppError('识别图片已过期或正在处理', 409)
    }
    const task = await tx.recognitionTask.create({
      data: { userId, mediaId, expiresAt: media.expiresAt },
      include: { media: true }
    })
    return view(task)
  })
}

export async function detail(userId, id) {
  return view(await ownedTaskOr404(userId, id))
}

export async function retry(userId, id) {
  if (!config.ai.enabled) throw new AppError('AI 识鸟服务升级中', 503)
  const task = await ownedTaskOr404(userId, id)
  const now = new Date()
  if (task.expiresAt <= now || !task.media.expiresAt || task.media.expiresAt <= now) {
    throw new AppError('识别任务已过期', 410)
  }
  if (task.status === 'confirmed') return view(task)
  if (task.status === 'pending' || task.status === 'processing') return view(task)
  if (![RECOGNITION_TASK_PURPOSE, 'recognition'].includes(task.media.purpose)
    || task.media.type !== 'image'
    || task.media.mimeType !== 'image/jpeg'
    || !Number.isInteger(task.media.size)
    || task.media.size <= 0
    || task.media.observationId
    || task.media.postId) {
    throw new AppError('识别图片不可用', 409)
  }
  if (task.retryCount >= MAX_RETRY_COUNT) throw new AppError('识别重试次数已用完', 409)

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(424973211)`
    await lockActiveUser(tx, userId)
    const current = await ownedTaskOr404(userId, id, tx)
    if (current.status === 'pending' || current.status === 'processing' || current.status === 'confirmed') {
      return view(current)
    }
    if (current.status !== 'failed' || current.retryCount >= MAX_RETRY_COUNT) {
      throw new AppError('识别重试次数已用完', 409)
    }
    const retryNow = new Date()
    if (current.expiresAt <= retryNow
      || !current.media.expiresAt
      || current.media.expiresAt <= retryNow) {
      throw new AppError('识别任务已过期', 410)
    }
    if (![RECOGNITION_TASK_PURPOSE, 'recognition'].includes(current.media.purpose)
      || current.media.type !== 'image'
      || current.media.mimeType !== 'image/jpeg'
      || !Number.isInteger(current.media.size)
      || current.media.size <= 0
      || current.media.observationId
      || current.media.postId) {
      throw new AppError('识别图片不可用', 409)
    }
    const queued = await tx.recognitionTask.count({
      where: { status: { in: ['pending', 'processing'] } }
    })
    if (queued >= config.ai.maxQueue) throw new AppError('识别服务繁忙，请稍后再试', 503)

    const updated = await tx.recognitionTask.updateMany({
      where: {
        id,
        userId,
        status: 'failed',
        retryCount: { lt: MAX_RETRY_COUNT },
        observationId: null,
        expiresAt: { gt: new Date() }
      },
      data: {
        status: 'pending',
        failureCode: null,
        startedAt: null,
        completedAt: null,
        retryCount: { increment: 1 }
      }
    })
    if (updated.count !== 1) throw new AppError('识别任务状态已变更', 409)
    return view(await ownedTaskOr404(userId, id, tx))
  })
}

export async function confirm(userId, id, input) {
  const { speciesId } = parseBody(confirmSchema, input, '鸟种参数不正确')
  const task = await ownedTaskOr404(userId, id)
  if (task.observationId) {
    const existing = await existingObservation(prisma, task)
    if (!existing) throw new AppError('已确认记录不存在', 409)
    return serializeObservation(existing)
  }

  const now = new Date()
  if (task.expiresAt <= now || !task.media.expiresAt || task.media.expiresAt <= now) {
    throw new AppError('识别任务已过期', 410)
  }
  if (task.status !== 'succeeded') throw new AppError('识别尚未完成', 409)
  if (![RECOGNITION_TASK_PURPOSE, 'recognition'].includes(task.media.purpose)
    || task.media.observationId
    || task.media.postId) {
    throw new AppError('识别图片不可用', 409)
  }

  const species = await prisma.birdSpecies.findUnique({ where: { id: speciesId } })
  if (!species) throw new AppError('鸟种不存在', 404)

  const observation = await prisma.$transaction(async (tx) => {
    await lockActiveUser(tx, userId)
    const current = await ownedTaskOr404(userId, id, tx)
    if (current.observationId) {
      const existing = await existingObservation(tx, current)
      if (!existing) throw new AppError('已确认记录不存在', 409)
      return existing
    }

    const taskClaim = await tx.recognitionTask.updateMany({
      where: {
        id,
        userId,
        status: 'succeeded',
        observationId: null,
        expiresAt: { gt: new Date() }
      },
      data: { status: 'confirming' }
    })
    if (taskClaim.count !== 1) {
      const raced = await tx.recognitionTask.findUnique({ where: { id } })
      const existing = raced?.userId === userId ? await existingObservation(tx, raced) : null
      if (existing) return existing
      throw new AppError('识别任务状态已变更', 409)
    }

    const mediaClaim = await tx.mediaAsset.updateMany({
      where: usableRecognitionMediaWhere(
        userId,
        current.mediaId,
        new Date(),
        [RECOGNITION_TASK_PURPOSE, 'recognition']
      ),
      data: { purpose: RECOGNITION_CONFIRMING_PURPOSE }
    })
    if (mediaClaim.count !== 1) throw new AppError('识别图片已过期或不可用', 409)

    const created = await tx.observation.create({
      data: {
        userId,
        speciesId: species.id,
        title: species.comName,
        observedAt: new Date(),
        status: 'confirmed',
        source: 'ai'
      }
    })
    const mediaBound = await tx.mediaAsset.updateMany({
      where: {
        id: current.mediaId,
        userId,
        purpose: RECOGNITION_CONFIRMING_PURPOSE,
        observationId: null,
        postId: null
      },
      data: { observationId: created.id, purpose: 'observation', expiresAt: null }
    })
    if (mediaBound.count !== 1) throw new AppError('识别图片绑定失败', 409)

    const taskBound = await tx.recognitionTask.updateMany({
      where: { id, userId, status: 'confirming', observationId: null },
      data: { status: 'confirmed', observationId: created.id, confirmedAt: new Date() }
    })
    if (taskBound.count !== 1) throw new AppError('识别记录绑定失败', 409)

    return tx.observation.findUnique({
      where: { id: created.id },
      include: { species: true, mediaAssets: true }
    })
  })
  return serializeObservation(observation)
}
