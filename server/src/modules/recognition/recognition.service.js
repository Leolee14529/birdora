import prisma from '../../db/prisma.js'
import config from '../../config/index.js'
import { AppError } from '../../utils/appError.js'
import { serializeMedia } from '../media/media.service.js'
import { serializeObservation } from '../observation/observation.service.js'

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

export async function create(userId, { mediaId }) {
  if (!config.ai.enabled) throw new AppError('AI 识鸟服务升级中', 503)
  const media = await prisma.mediaAsset.findUnique({ where: { id: Number(mediaId) } })
  if (!media || media.userId !== userId || media.type !== 'image') throw new AppError('识别图片不存在', 404)
  const existing = await prisma.recognitionTask.findUnique({ where: { mediaId: media.id }, include: { media: true } })
  if (existing) return view(existing)
  const since = new Date(Date.now() - 10 * 60 * 1000)
  const [recent, queued] = await Promise.all([
    prisma.recognitionTask.count({ where: { userId, createdAt: { gte: since } } }),
    prisma.recognitionTask.count({ where: { status: { in: ['pending', 'processing'] } } })
  ])
  if (recent >= 10) throw new AppError('操作过于频繁，请稍后再试', 429)
  if (queued >= config.ai.maxQueue) throw new AppError('识别服务繁忙，请稍后再试', 503)
  const task = await prisma.recognitionTask.create({
    data: { userId, mediaId: media.id, expiresAt: media.expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000) },
    include: { media: true }
  })
  return view(task)
}

export async function detail(userId, id) {
  const task = await prisma.recognitionTask.findUnique({ where: { id }, include: { media: true } })
  if (!task || task.userId !== userId) throw new AppError('识别任务不存在', 404)
  return view(task)
}

export async function retry(userId, id) {
  if (!config.ai.enabled) throw new AppError('AI 识鸟服务升级中', 503)
  const task = await prisma.recognitionTask.findUnique({ where: { id }, include: { media: true } })
  if (!task || task.userId !== userId) throw new AppError('识别任务不存在', 404)
  if (task.expiresAt < new Date()) throw new AppError('识别任务已过期', 410)
  if (task.status === 'confirmed') return view(task)
  const next = await prisma.recognitionTask.update({
    where: { id },
    data: { status: 'pending', failureCode: null, startedAt: null, completedAt: null, retryCount: 0 },
    include: { media: true }
  })
  return view(next)
}

export async function confirm(userId, id, { speciesId }) {
  const task = await prisma.recognitionTask.findUnique({ where: { id }, include: { media: true } })
  if (!task || task.userId !== userId) throw new AppError('识别任务不存在', 404)
  if (task.observationId) {
    const existing = await prisma.observation.findUnique({ where: { id: task.observationId }, include: { species: true, mediaAssets: true } })
    return serializeObservation(existing)
  }
  if (task.expiresAt < new Date()) throw new AppError('识别任务已过期', 410)
  if (task.status !== 'succeeded' && task.status !== 'confirmed') throw new AppError('识别尚未完成', 409)
  const species = await prisma.birdSpecies.findUnique({ where: { id: Number(speciesId) } })
  if (!species) throw new AppError('鸟种不存在', 404)
  const observation = await prisma.$transaction(async (tx) => {
    const current = await tx.recognitionTask.findUnique({ where: { id } })
    if (current.observationId) return tx.observation.findUnique({ where: { id: current.observationId }, include: { species: true, mediaAssets: true } })
    const observation = await tx.observation.create({
      data: { userId, speciesId: species.id, title: species.comName, observedAt: new Date(), status: 'confirmed', source: 'ai' }
    })
    await tx.mediaAsset.update({
      where: { id: task.mediaId },
      data: { observationId: observation.id, purpose: 'observation', expiresAt: null }
    })
    await tx.recognitionTask.update({
      where: { id }, data: { status: 'confirmed', observationId: observation.id, confirmedAt: new Date() }
    })
    return tx.observation.findUnique({ where: { id: observation.id }, include: { species: true, mediaAssets: true } })
  })
  return serializeObservation(observation)
}
