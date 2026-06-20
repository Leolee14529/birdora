import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'

export async function list(userId) {
  return prisma.reviewTask.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } })
}

export async function create(userId, data) {
  if (!data.title) throw new AppError('待办标题不能为空')
  return prisma.reviewTask.create({
    data: {
      userId,
      title: data.title,
      observationId: data.observationId ? Number(data.observationId) : null
    }
  })
}

export async function update(userId, id, patch) {
  const existing = await prisma.reviewTask.findUnique({ where: { id: Number(id) } })
  if (!existing || existing.userId !== userId) throw new AppError('待办不存在', 404)
  const data = {}
  if (patch.title !== undefined) data.title = patch.title
  if (patch.done !== undefined) data.done = !!patch.done
  return prisma.reviewTask.update({ where: { id: Number(id) }, data })
}
