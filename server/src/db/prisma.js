import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

// 单例：避免 --watch 热重载时重复创建连接
const globalForPrisma = globalThis

export const prisma = globalForPrisma.prisma || new PrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export default prisma
