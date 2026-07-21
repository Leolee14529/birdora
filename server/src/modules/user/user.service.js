import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'
import { z } from 'zod'
import { verifyPassword } from '../../utils/password.js'
import { minioClient, BUCKET } from '../../db/minio.js'

const nullableText = (max) => z.union([z.string().trim().max(max), z.null()])
const profilePatchSchema = z.object({
  publicId: z.string(),
  nickname: z.string().trim().min(1).max(30),
  gender: z.union([z.enum(['男', '女', '保密']), z.null()]),
  birthday: z.union([z.string(), z.null()]),
  region: nullableText(100),
  signature: nullableText(100),
  avatarMediaId: z.union([z.number().int().positive(), z.null()])
}).strict().partial()

const readOnlyProfileFields = {
  level: '等级由系统维护，不能修改',
  joinedAt: '加入时间由系统维护，不能修改'
}

const validationMessages = {
  publicId: '公开 ID 格式不正确',
  nickname: '昵称需要 1–30 个字符',
  gender: '性别选项不正确',
  birthday: '生日格式不正确',
  region: '地区最多 100 个字符',
  signature: '个性签名最多 100 个字符',
  avatarMediaId: '头像媒体编号不正确'
}

function normalizePublicId(value) {
  const publicId = value.normalize('NFC').trim()
  const length = [...publicId].length
  if (length < 2 || length > 20 || /[\p{Cc}\p{Cf}]/u.test(publicId)) {
    throw new AppError('公开 ID 必须为 2–20 个可见字符')
  }
  return { publicId, publicIdKey: publicId.toLocaleLowerCase('en-US') }
}

function parseProfileDate(value, label) {
  if (value === null) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new AppError(`${label}格式应为 YYYY-MM-DD`)
  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new AppError(`${label}不是有效日期`)
  }
  const today = new Date()
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  if (date.getTime() > todayUtc) throw new AppError(`${label}不能晚于今天`)
  return date
}

function publicUser(u) {
  const { passwordHash, publicIdKey, avatarMedia, ...rest } = u
  return {
    ...rest,
    avatarUrl: u.avatarMediaId ? `/media/${u.avatarMediaId}/avatar` : u.avatarUrl
  }
}

export async function getProfile(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { avatarMedia: true } })
  if (!user) throw new AppError('用户不存在', 404)
  return publicUser(user)
}

export async function updateProfile(userId, patch) {
  if (patch && typeof patch === 'object') {
    for (const [field, message] of Object.entries(readOnlyProfileFields)) {
      if (Object.prototype.hasOwnProperty.call(patch, field)) throw new AppError(message)
    }
  }

  const parsed = profilePatchSchema.safeParse(patch)
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path?.[0]
    throw new AppError(validationMessages[field] || '资料包含不支持的字段')
  }
  const data = { ...parsed.data }

  if (data.publicId !== undefined) Object.assign(data, normalizePublicId(data.publicId))
  if (data.birthday !== undefined) data.birthday = parseProfileDate(data.birthday, '生日')
  if (data.avatarMediaId) {
    const media = await prisma.mediaAsset.findFirst({
      where: {
        id: data.avatarMediaId,
        userId,
        type: 'image',
        purpose: { in: ['avatar-draft', 'avatar', 'general'] },
        observationId: null,
        postId: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
      },
      select: { id: true }
    })
    if (!media) throw new AppError('头像图片不存在或不属于当前用户')
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data,
      include: { avatarMedia: true }
    })
    return publicUser(user)
  } catch (error) {
    if (error && error.code === 'P2002') throw new AppError('公开 ID 已被使用', 409)
    throw error
  }
}

export async function deleteAccount(userId, { password } = {}) {
  if (!password) throw new AppError('请输入当前账号密码')
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      passwordHash: true,
      mediaAssets: { select: { objectKey: true } }
    }
  })
  if (!user) throw new AppError('用户不存在', 404)
  if (!user.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    throw new AppError('密码不正确')
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { avatarMediaId: null } })
    await tx.recognitionTask.deleteMany({ where: { userId } })
    await tx.reviewTask.deleteMany({ where: { userId } })
    await tx.mediaAsset.deleteMany({ where: { userId } })
    await tx.userAchievement.deleteMany({ where: { userId } })
    await tx.favorite.deleteMany({ where: { userId } })
    await tx.device.deleteMany({ where: { userId } })
    await tx.message.deleteMany({ where: { userId } })
    await tx.post.deleteMany({ where: { userId } })
    await tx.observation.deleteMany({ where: { userId } })
    await tx.user.delete({ where: { id: userId } })
  })

  const objectKeys = user.mediaAssets.map((item) => item.objectKey).filter(Boolean)
  for (const objectKey of objectKeys) {
    try {
      await minioClient.removeObject(BUCKET, objectKey)
    } catch (error) {
      console.error('[MEDIA_CLEANUP_FAILED]')
    }
  }
  return { deleted: true }
}

// 成就列表：所有成就定义 + 当前用户的进度/解锁状态；category 取 code 前缀
export async function getAchievements(userId) {
  const [all, mine] = await Promise.all([
    prisma.achievement.findMany({ orderBy: { id: 'asc' } }),
    prisma.userAchievement.findMany({ where: { userId } })
  ])
  const byId = {}
  for (const ua of mine) byId[ua.achievementId] = ua
  return all.map((a) => {
    const ua = byId[a.id]
    return {
      code: a.code,
      title: a.title,
      description: a.description,
      badgeUrl: a.badgeUrl,
      target: a.target,
      progress: ua ? ua.progress : 0,
      unlocked: ua ? ua.unlocked : false,
      unlockedAt: ua ? ua.unlockedAt : null,
      category: (a.code.split('_')[0]) || 'other'
    }
  })
}

export async function getStats(userId) {
  const [observations, distinctSpecies, favorites, achievements] = await Promise.all([
    prisma.observation.count({ where: { userId } }),
    prisma.observation.findMany({
      where: { userId, speciesId: { not: null } },
      distinct: ['speciesId'],
      select: { speciesId: true }
    }),
    prisma.favorite.count({ where: { userId } }),
    prisma.userAchievement.count({ where: { userId, unlocked: true } })
  ])
  return {
    observations,
    species: distinctSpecies.length,
    favorites,
    achievements
  }
}
