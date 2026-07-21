import { z } from 'zod'
import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'
import { lockActiveUser } from '../user/accountState.js'

const createSchema = z.object({
  title: z.string().trim().min(1).max(100),
  observationId: z.union([z.number().int().positive(), z.null()]).optional()
}).strict()

const updateSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  done: z.boolean().optional()
}).strict().refine((data) => Object.keys(data).length > 0)

function positiveId(value) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new AppError('待办不存在', 404)
  return id
}

export async function list(userId) {
  return prisma.reviewTask.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } })
}

export async function create(userId, input) {
  const parsed = createSchema.safeParse(input)
  if (!parsed.success) throw new AppError('待办内容格式不正确', 400)
  const data = parsed.data

  return prisma.$transaction(async (tx) => {
    await lockActiveUser(tx, userId)
    if (data.observationId) {
      const observation = await tx.observation.findFirst({
        where: { id: data.observationId, userId },
        select: { id: true }
      })
      if (!observation) throw new AppError('观测记录不存在', 404)
    }
    return tx.reviewTask.create({
      data: {
        userId,
        title: data.title,
        observationId: data.observationId ?? null
      }
    })
  })
}

export async function update(userId, id, input) {
  const taskId = positiveId(id)
  const parsed = updateSchema.safeParse(input)
  if (!parsed.success) throw new AppError('待办修改内容格式不正确', 400)

  return prisma.$transaction(async (tx) => {
    await lockActiveUser(tx, userId)
    const updated = await tx.reviewTask.updateMany({
      where: { id: taskId, userId },
      data: parsed.data
    })
    if (updated.count !== 1) throw new AppError('待办不存在', 404)
    return tx.reviewTask.findUnique({ where: { id: taskId } })
  })
}
