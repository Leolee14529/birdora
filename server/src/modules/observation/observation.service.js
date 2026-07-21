import { z } from 'zod'
import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'
import {
  MEDIA_DELETE_PENDING_PURPOSE,
  purgePendingMedia,
  serializeMedia
} from '../media/media.service.js'
import { lockActiveUser } from '../user/accountState.js'

const MAX_DIARY_MEDIA = 9

const nullableText = (max) => z.union([z.string().trim().max(max), z.null()]).optional()
const createSchema = z.object({
  title: nullableText(100),
  speciesId: z.union([z.number().int().positive(), z.null()]).optional(),
  observedAt: z.union([z.string().trim().min(1).max(64), z.null()]).optional(),
  locationName: nullableText(200),
  latitude: z.union([z.number().finite().min(-90).max(90), z.null()]).optional(),
  longitude: z.union([z.number().finite().min(-180).max(180), z.null()]).optional(),
  status: z.enum(['pending', 'confirmed']).optional(),
  note: nullableText(5000),
  source: z.literal('manual').optional(),
  mediaIds: z.array(z.number().int().positive()).optional()
}).strict()

const updateSchema = z.object({
  title: nullableText(100),
  speciesId: z.union([z.number().int().positive(), z.null()]).optional(),
  observedAt: z.union([z.string().trim().min(1).max(64), z.null()]).optional(),
  locationName: nullableText(200),
  latitude: z.union([z.number().finite().min(-90).max(90), z.null()]).optional(),
  longitude: z.union([z.number().finite().min(-180).max(180), z.null()]).optional(),
  status: z.enum(['pending', 'confirmed', 'archived', 'supplement']).optional(),
  note: nullableText(5000)
}).strict().refine((data) => Object.keys(data).length > 0)

function positiveId(value, label = '记录') {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new AppError(`${label}不存在`, 404)
  return id
}

function normalizedText(value) {
  if (value === undefined || value === null) return null
  const text = value.trim()
  return text || null
}

function parseObservedAt(value) {
  if (value === undefined || value === null) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new AppError('观测时间格式不正确', 400)
  return date
}

function parseCreate(data) {
  if (Array.isArray(data?.mediaIds)) {
    if (data.mediaIds.length > MAX_DIARY_MEDIA) throw new AppError('每篇日记最多上传 9 张图片', 400)
    if (new Set(data.mediaIds).size !== data.mediaIds.length) {
      throw new AppError('日记图片编号不能重复', 400)
    }
  }
  const parsed = createSchema.safeParse(data)
  if (!parsed.success) throw new AppError('日记内容格式不正确', 400)
  return parsed.data
}

export function serializeObservation(observation) {
  if (!observation) return observation
  return {
    ...observation,
    mediaAssets: Array.isArray(observation.mediaAssets)
      ? observation.mediaAssets
          .filter((media) => media.userId === observation.userId)
          .map(serializeMedia)
      : observation.mediaAssets
  }
}

export async function list(userId, { status, page = 1, size = 20 }) {
  const where = { userId }
  if (status) where.status = status
  const take = Math.min(Number(size) || 20, 100)
  const normalizedPage = Math.max(Number(page) || 1, 1)
  const skip = (normalizedPage - 1) * take
  const [items, total] = await Promise.all([
    prisma.observation.findMany({
      where,
      include: { species: true, mediaAssets: true },
      take,
      skip,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.observation.count({ where })
  ])
  return { items: items.map(serializeObservation), total, page: normalizedPage, size: take }
}

export async function getById(userId, id) {
  const observationId = positiveId(id)
  const obs = await prisma.observation.findUnique({
    where: { id: observationId },
    include: { species: true, mediaAssets: true }
  })
  if (!obs || obs.userId !== userId) throw new AppError('记录不存在', 404)
  return serializeObservation(obs)
}

export async function create(userId, input) {
  const data = parseCreate(input)
  const mediaIds = data.mediaIds || []
  const now = new Date()
  const observation = await prisma.$transaction(async (tx) => {
    await lockActiveUser(tx, userId)
    if (mediaIds.length) {
      const drafts = await tx.mediaAsset.findMany({
        where: {
          id: { in: mediaIds },
          userId,
          purpose: 'diary-draft',
          observationId: null,
          postId: null,
          type: 'image',
          expiresAt: { gt: now }
        },
        select: { id: true }
      })
      if (drafts.length !== mediaIds.length) {
        throw new AppError('日记图片不可用，请重新选择', 400)
      }
    }

    const created = await tx.observation.create({
      data: {
        userId,
        title: normalizedText(data.title),
        speciesId: data.speciesId ?? null,
        observedAt: parseObservedAt(data.observedAt),
        locationName: normalizedText(data.locationName),
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        status: data.status || 'pending',
        note: normalizedText(data.note),
        source: 'manual'
      }
    })

    if (mediaIds.length) {
      const bound = await tx.mediaAsset.updateMany({
        where: {
          id: { in: mediaIds },
          userId,
          purpose: 'diary-draft',
          observationId: null,
          postId: null,
          type: 'image',
          expiresAt: { gt: now }
        },
        data: { observationId: created.id, purpose: 'observation', expiresAt: null }
      })
      if (bound.count !== mediaIds.length) {
        throw new AppError('日记图片不可用，请重新选择', 409)
      }
    }

    return tx.observation.findUnique({
      where: { id: created.id },
      include: { species: true, mediaAssets: true }
    })
  })
  return serializeObservation(observation)
}

export async function update(userId, id, patch) {
  const observationId = positiveId(id)
  const parsed = updateSchema.safeParse(patch)
  if (!parsed.success) throw new AppError('记录修改内容格式不正确', 400)
  const data = { ...parsed.data }
  if (data.title !== undefined) data.title = normalizedText(data.title)
  if (data.locationName !== undefined) data.locationName = normalizedText(data.locationName)
  if (data.note !== undefined) data.note = normalizedText(data.note)
  if (data.observedAt !== undefined) data.observedAt = parseObservedAt(data.observedAt)
  const existing = await prisma.observation.findUnique({ where: { id: observationId } })
  if (!existing || existing.userId !== userId) throw new AppError('记录不存在', 404)
  if (data.speciesId) {
    const species = await prisma.birdSpecies.findUnique({ where: { id: data.speciesId } })
    if (!species) throw new AppError('鸟种不存在', 404)
  }
  const updated = await prisma.observation.update({
    where: { id: observationId },
    data,
    include: { species: true, mediaAssets: true }
  })
  return serializeObservation(updated)
}

export async function remove(userId, id) {
  const observationId = positiveId(id)
  const pendingMedia = await prisma.$transaction(async (tx) => {
    await lockActiveUser(tx, userId)
    const existing = await tx.observation.findUnique({ where: { id: observationId } })
    if (!existing || existing.userId !== userId) throw new AppError('记录不存在', 404)
    const media = await tx.mediaAsset.findMany({
      where: { userId, observationId },
      select: { id: true, userId: true, objectKey: true }
    })
    // 历史媒体登记接口可能留下跨租户 FK。删除受害者日记时解除外部
    // owner 的引用，但绝不加载或删除对方对象；所有引用该日记的待办都删除。
    await tx.mediaAsset.updateMany({
      where: { userId: { not: userId }, observationId },
      data: { observationId: null }
    })
    await tx.reviewTask.deleteMany({ where: { observationId } })
    await tx.recognitionTask.deleteMany({
      where: {
        OR: [
          { observationId },
          { mediaId: { in: media.map((item) => item.id) } }
        ]
      }
    })
    if (media.length) {
      const marked = await tx.mediaAsset.updateMany({
        where: { id: { in: media.map((item) => item.id) }, userId, observationId },
        data: {
          observationId: null,
          purpose: MEDIA_DELETE_PENDING_PURPOSE,
          expiresAt: new Date()
        }
      })
      if (marked.count !== media.length) throw new AppError('日记图片删除准备失败，请重试', 409)
    }
    await tx.observation.delete({ where: { id: observationId } })
    return media
  })

  const cleanup = await purgePendingMedia(pendingMedia)
  return { id: observationId, mediaCleanupPending: cleanup.failed }
}
