import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'

export async function list({ keyword, page = 1, size = 20 }) {
  const where = keyword
    ? {
        OR: [
          { comName: { contains: keyword } },
          { sciName: { contains: keyword, mode: 'insensitive' } }
        ]
      }
    : {}
  const take = Math.min(Number(size) || 20, 100)
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take
  const [items, total] = await Promise.all([
    prisma.birdSpecies.findMany({ where, take, skip, orderBy: { taxonOrder: 'asc' } }),
    prisma.birdSpecies.count({ where })
  ])
  return { items, total, page: Number(page) || 1, size: take }
}

export async function getById(id) {
  const s = await prisma.birdSpecies.findUnique({ where: { id: Number(id) } })
  if (!s) throw new AppError('鸟种不存在', 404)
  return s
}

export async function hot(limit = 10) {
  return prisma.birdSpecies.findMany({
    take: Math.min(Number(limit) || 10, 50),
    orderBy: { taxonOrder: 'asc' }
  })
}
