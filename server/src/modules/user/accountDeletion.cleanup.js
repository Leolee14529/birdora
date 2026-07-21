import prisma from '../../db/prisma.js'
import config from '../../config/index.js'
import { AppError } from '../../utils/appError.js'
import {
  ACCOUNT_DELETE_PENDING_PURPOSE,
  MEDIA_UPLOAD_STAGED_PURPOSE,
  purgePendingMedia
} from '../media/media.service.js'
import {
  ACCOUNT_TOMBSTONE_PREFIX,
  isAccountTombstone,
  lockUserForMutation
} from './accountState.js'

export { ACCOUNT_TOMBSTONE_PREFIX, isAccountTombstone }

// 可在首次注销和后续 cron 重试中复用：每次都重扫迟到的并发写入。
export async function sweepAccountData(tx, userId, { databaseNow } = {}) {
  if (!(databaseNow instanceof Date)) throw new AppError('数据库时间不可用，请稍后重试', 503)
  await tx.user.update({ where: { id: userId }, data: { avatarMediaId: null } })
  const [observations, posts, media] = await Promise.all([
    tx.observation.findMany({ where: { userId }, select: { id: true } }),
    tx.post.findMany({ where: { userId }, select: { id: true } }),
    tx.mediaAsset.findMany({
      where: { userId },
      select: { id: true, userId: true, objectKey: true, purpose: true, expiresAt: true }
    })
  ])
  const observationIds = observations.map((item) => item.id)
  const postIds = posts.map((item) => item.id)
  const mediaIds = media.map((item) => item.id)

  await tx.recognitionTask.deleteMany({
    where: {
      OR: [
        { userId },
        ...(observationIds.length ? [{ observationId: { in: observationIds } }] : []),
        ...(mediaIds.length ? [{ mediaId: { in: mediaIds } }] : [])
      ]
    }
  })
  await tx.reviewTask.deleteMany({
    where: {
      OR: [
        { userId },
        ...(observationIds.length ? [{ observationId: { in: observationIds } }] : [])
      ]
    }
  })
  await tx.userAchievement.deleteMany({ where: { userId } })
  await tx.favorite.deleteMany({ where: { userId } })
  await tx.device.deleteMany({ where: { userId } })
  await tx.message.deleteMany({ where: { userId } })

  // 旧媒体登记接口曾允许 owner 与 observation/post 不一致。注销前只解除
  // 外部 owner 的引用，不删除对方对象；本账号自己的对象继续走 tombstone。
  if (observationIds.length) {
    await tx.mediaAsset.updateMany({
      where: { userId: { not: userId }, observationId: { in: observationIds } },
      data: { observationId: null }
    })
  }
  if (postIds.length) {
    await tx.mediaAsset.updateMany({
      where: { userId: { not: userId }, postId: { in: postIds } },
      data: { postId: null }
    })
  }
  // upload-staged 是 writer fencing marker：不论 age/lease 都不能被任何
  // 自动清理或账号 sweep 改写/删除。
  const deletableMedia = media.filter((item) => item.purpose !== MEDIA_UPLOAD_STAGED_PURPOSE)
  if (deletableMedia.length) {
    const marked = await tx.mediaAsset.updateMany({
      where: { userId, id: { in: deletableMedia.map((item) => item.id) } },
      data: {
        observationId: null,
        postId: null,
        purpose: ACCOUNT_DELETE_PENDING_PURPOSE,
        expiresAt: databaseNow
      }
    })
    if (marked.count !== deletableMedia.length) throw new AppError('账号删除准备失败，请重试', 409)
  }

  await tx.post.deleteMany({ where: { userId } })
  await tx.observation.deleteMany({ where: { userId } })
  return deletableMedia
}

async function prepareTombstone(userId, { maxMedia = 5 } = {}) {
  return prisma.$transaction(async (tx) => {
    const user = await lockUserForMutation(tx, userId)
    if (!user) return { gone: true, media: [] }
    if (!isAccountTombstone(user.publicIdKey)) return { gone: false, active: true, media: [] }
    const media = await sweepAccountData(tx, userId, { databaseNow: user.databaseNow })
    return { gone: false, active: false, media: media.slice(0, maxMedia) }
  })
}

export async function purgeAccountTombstone(userId, { maxMedia = 5, deadlineAt = Infinity } = {}) {
  const prepared = await prepareTombstone(userId, { maxMedia })
  if (prepared.gone) return { removed: 0, failed: 0, pending: 0, finalized: true }
  if (prepared.active) return { removed: 0, failed: 1, pending: 0, finalized: false }

  // 未验证 bucket 版本历史前，removeObject 可能只写 delete marker。保留
  // 匿名账号和全部媒体指针，绝不误报已完成物理擦除。
  if (!config.minio.erasureVerified) {
    const pending = await prisma.mediaAsset.count({ where: { userId } })
    return { removed: 0, failed: 0, pending, finalized: false, erasureBlocked: true }
  }

  const cleanup = await purgePendingMedia(
    prepared.media,
    ACCOUNT_DELETE_PENDING_PURPOSE,
    { maxItems: maxMedia, deadlineAt }
  )
  const pending = await prisma.mediaAsset.count({ where: { userId } })
  if (pending > 0) return { ...cleanup, pending, finalized: false }

  try {
    const deleted = await prisma.user.deleteMany({
      where: { id: userId, publicIdKey: { startsWith: ACCOUNT_TOMBSTONE_PREFIX } }
    })
    return { ...cleanup, pending: 0, finalized: deleted.count === 1 }
  } catch (error) {
    // 迟到的旧版写请求可能刚刚建立新外键；保留 tombstone 给下次重扫。
    console.error('[ACCOUNT_TOMBSTONE_FINALIZE_FAILED]', { name: error?.name || 'Error' })
    return { ...cleanup, failed: cleanup.failed + 1, pending: 0, finalized: false }
  }
}

export async function cleanupAccountTombstones({
  take = 5,
  maxMediaPerUser = 5,
  deadlineAt = Date.now() + 70_000
} = {}) {
  const batchSize = Math.min(Math.max(Number(take) || 5, 1), 25)
  let scanned = 0
  let finalized = 0
  let pending = 0
  let failed = 0
  let budgetExhausted = false
  // 每次只取固定数量；prepare 会触碰 updatedAt，让长期失败 tombstone
  // 轮转到队尾，避免既无限全表扫描又饿死后续账号。
  const users = await prisma.user.findMany({
    where: { publicIdKey: { startsWith: ACCOUNT_TOMBSTONE_PREFIX } },
    select: { id: true },
    take: batchSize,
    orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }]
  })
  for (const user of users) {
    if (Date.now() >= deadlineAt) {
      budgetExhausted = true
      break
    }
    scanned += 1
    try {
      // 独立语句先提交轮转时间；即使后续 sweep 事务永久失败并回滚，
      // poison tombstone 也不会在每轮固定占住最前面的窗口。
      await prisma.$executeRaw`
        UPDATE users
        SET updated_at = CURRENT_TIMESTAMP
        WHERE id = ${user.id}
          AND LEFT(public_id_key, ${ACCOUNT_TOMBSTONE_PREFIX.length}) = ${ACCOUNT_TOMBSTONE_PREFIX}
      `
      const result = await purgeAccountTombstone(user.id, {
        maxMedia: maxMediaPerUser,
        deadlineAt
      })
      if (result.finalized) finalized += 1
      pending += result.pending
      failed += result.failed
    } catch (error) {
      failed += 1
      console.error('[ACCOUNT_TOMBSTONE_CLEANUP_FAILED]', {
        userId: user.id,
        name: error?.name || 'Error'
      })
    }
  }
  return { scanned, finalized, pending, failed, budgetExhausted }
}
