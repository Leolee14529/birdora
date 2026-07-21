import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'

export async function list(userId, { status, page = 1, size = 20 }) {
  const where = { userId }
  if (status) where.status = status
  const take = Math.min(Number(size) || 20, 100)
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take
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
  return { items, total, page: Number(page) || 1, size: take }
}

export async function getById(userId, id) {
  const obs = await prisma.observation.findUnique({
    where: { id: Number(id) },
    include: { species: true, mediaAssets: true }
  })
  if (!obs || obs.userId !== userId) throw new AppError('记录不存在', 404)
  return obs
}

export async function create(userId, data) {
  return prisma.observation.create({
    data: {
      userId,
      title: data.title || null,
      speciesId: data.speciesId ? Number(data.speciesId) : null,
      observedAt: data.observedAt ? new Date(data.observedAt) : null,
      locationName: data.locationName || null,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      status: data.status || 'pending',
      note: data.note || null,
      source: data.source || 'manual'
    }
  })
}

const EDITABLE = ['title', 'speciesId', 'observedAt', 'locationName', 'latitude', 'longitude', 'status', 'note', 'source']

export async function update(userId, id, patch) {
  const existing = await prisma.observation.findUnique({ where: { id: Number(id) } })
  if (!existing || existing.userId !== userId) throw new AppError('记录不存在', 404)
  const data = {}
  for (const k of EDITABLE) if (patch[k] !== undefined) data[k] = patch[k]
  if (data.speciesId !== undefined) data.speciesId = data.speciesId ? Number(data.speciesId) : null
  if (data.observedAt !== undefined) data.observedAt = data.observedAt ? new Date(data.observedAt) : null
  return prisma.observation.update({ where: { id: Number(id) }, data })
}

export async function remove(userId, id) {
  const observationId = Number(id)
  const existing = await prisma.observation.findUnique({ where: { id: observationId } })
  if (!existing || existing.userId !== userId) throw new AppError('记录不存在', 404)
  await prisma.$transaction(async (tx) => {
    await tx.reviewTask.deleteMany({ where: { userId, observationId } })
    await tx.recognitionTask.deleteMany({ where: { userId, observationId } })
    await tx.mediaAsset.updateMany({ where: { userId, observationId }, data: { observationId: null } })
    await tx.observation.delete({ where: { id: observationId } })
  })
  return { id: observationId }
}
