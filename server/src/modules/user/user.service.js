import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { verifyPassword } from '../../utils/password.js'
import {
  AVATAR_DELETE_PENDING_PURPOSE,
  purgePendingMedia
} from '../media/media.service.js'
import {
  ACCOUNT_TOMBSTONE_PREFIX,
  purgeAccountTombstone,
  sweepAccountData
} from './accountDeletion.cleanup.js'
import {
  isAccountTombstone,
  lockActiveUser,
  lockUserForMutation
} from './accountState.js'
import { serializeOwnUser } from './profileSerializer.js'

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

export async function getProfile(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { avatarMedia: true } })
  if (!user) throw new AppError('用户不存在', 404)
  return serializeOwnUser(user)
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
  try {
    let replacedAvatar = null
    const user = await prisma.$transaction(async (tx) => {
      const current = await lockActiveUser(tx, userId)

      const hasAvatarPatch = Object.prototype.hasOwnProperty.call(data, 'avatarMediaId')
      const requestedAvatarId = hasAvatarPatch ? data.avatarMediaId : current.avatarMediaId
      if (hasAvatarPatch && requestedAvatarId && requestedAvatarId !== current.avatarMediaId) {
        const claimed = await tx.mediaAsset.updateMany({
          where: {
            id: requestedAvatarId,
            userId,
            type: 'image',
            purpose: 'avatar-draft',
            mimeType: 'image/jpeg',
            size: { gt: 0 },
            objectKey: { startsWith: `${userId}/avatar-draft/`, endsWith: '.jpg' },
            observationId: null,
            postId: null,
            avatarFor: null,
            expiresAt: { gt: new Date() }
          },
          data: { purpose: 'avatar', expiresAt: null }
        })
        if (claimed.count !== 1) throw new AppError('头像图片不存在或不属于当前用户')
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data,
        include: { avatarMedia: true }
      })

      if (hasAvatarPatch && current.avatarMediaId && current.avatarMediaId !== requestedAvatarId) {
        replacedAvatar = await tx.mediaAsset.findFirst({
          where: {
            id: current.avatarMediaId,
            userId,
            purpose: { in: ['avatar', 'avatar-draft', 'general'] },
            observationId: null,
            postId: null,
            avatarFor: null
          },
          select: { id: true, userId: true, objectKey: true }
        })
        if (replacedAvatar) {
          const marked = await tx.mediaAsset.updateMany({
            where: {
              id: replacedAvatar.id,
              userId,
              purpose: { in: ['avatar', 'avatar-draft', 'general'] },
              observationId: null,
              postId: null,
              avatarFor: null
            },
            data: { purpose: AVATAR_DELETE_PENDING_PURPOSE, expiresAt: new Date() }
          })
          if (marked.count !== 1) replacedAvatar = null
        }
      }
      return updated
    })

    if (replacedAvatar) {
      await purgePendingMedia([replacedAvatar], AVATAR_DELETE_PENDING_PURPOSE)
    }
    return serializeOwnUser(user)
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
      passwordHash: true
    }
  })
  if (!user) throw new AppError('用户不存在', 404)
  if (!user.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    throw new AppError('密码不正确')
  }

  const tombstone = `${ACCOUNT_TOMBSTONE_PREFIX}${userId}:${randomUUID()}`
  await prisma.$transaction(async (tx) => {
    const locked = await lockUserForMutation(tx, userId)
    if (!locked || isAccountTombstone(locked.publicIdKey)) return
    if (locked.passwordHash !== user.passwordHash) {
      throw new AppError('账号状态已变更，请重试', 409)
    }

    await sweepAccountData(tx, userId)
    await tx.user.update({
      where: { id: userId },
      data: {
        publicId: tombstone,
        publicIdKey: tombstone,
        phone: null,
        email: null,
        passwordHash: null,
        wxOpenid: null,
        wxUnionid: null,
        nickname: null,
        avatarUrl: null,
        gender: null,
        birthday: null,
        region: null,
        signature: null
      }
    })
  })

  let cleanup
  try {
    cleanup = await purgeAccountTombstone(userId)
  } catch (error) {
    // 身份已在上面事务中撤销；后续故障交给持久化 cron，不返回无法重试的 500。
    console.error('[ACCOUNT_TOMBSTONE_PURGE_DEFERRED]', { name: error?.name || 'Error' })
    cleanup = { finalized: false, pending: null }
  }
  return {
    deletionAccepted: true,
    deleted: cleanup.finalized,
    cleanupPending: !cleanup.finalized,
    mediaCleanupPending: cleanup.pending,
    storageErasureComplete: cleanup.finalized
  }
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
