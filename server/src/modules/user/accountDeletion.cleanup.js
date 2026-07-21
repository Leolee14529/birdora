import prisma from '../../db/prisma.js'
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
export async function sweepAccountData(tx, userId) {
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
  const now = new Date()
  const deletableMedia = media.filter((item) => !(
    item.purpose === MEDIA_UPLOAD_STAGED_PURPOSE
    && item.expiresAt
    && item.expiresAt > now
  ))
  if (deletableMedia.length) {
    const marked = await tx.mediaAsset.updateMany({
      where: { userId, id: { in: deletableMedia.map((item) => item.id) } },
      data: {
        observationId: null,
        postId: null,
        purpose: ACCOUNT_DELETE_PENDING_PURPOSE,
        expiresAt: new Date()
      }
    })
    if (marked.count !== deletableMedia.length) throw new AppError('账号删除准备失败，请重试', 409)
  }

  await tx.post.deleteMany({ where: { userId } })
  await tx.observation.deleteMany({ where: { userId } })
  return deletableMedia
}

async function prepareTombstone(userId) {
  return prisma.$transaction(async (tx) => {
    const user = await lockUserForMutation(tx, userId)
    if (!user) return { gone: true, media: [] }
    if (!isAccountTombstone(user.publicIdKey)) return { gone: false, active: true, media: [] }
    const media = await sweepAccountData(tx, userId)
    return { gone: false, active: false, media }
  })
}

export async function purgeAccountTombstone(userId) {
  const prepared = await prepareTombstone(userId)
  if (prepared.gone) return { removed: 0, failed: 0, pending: 0, finalized: true }
  if (prepared.active) return { removed: 0, failed: 1, pending: 0, finalized: false }

  const cleanup = await purgePendingMedia(prepared.media, ACCOUNT_DELETE_PENDING_PURPOSE)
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

export async function cleanupAccountTombstones({ take = 100 } = {}) {
  const batchSize = Math.min(Math.max(Number(take) || 100, 1), 500)
  const newest = await prisma.user.findFirst({
    where: { publicIdKey: { startsWith: ACCOUNT_TOMBSTONE_PREFIX } },
    select: { id: true },
    orderBy: { id: 'desc' }
  })
  if (!newest) return { scanned: 0, finalized: 0, pending: 0, failed: 0 }

  let cursor = 0
  let scanned = 0
  let finalized = 0
  let pending = 0
  let failed = 0
  // 对本轮开始时已有 tombstone 做有限的 keyset 全扫描；持久异常不会阻塞
  // 后续 ID，新产生的 tombstone 留给下一轮，避免固定头部和无限追赶。
  while (cursor < newest.id) {
    const users = await prisma.user.findMany({
      where: {
        publicIdKey: { startsWith: ACCOUNT_TOMBSTONE_PREFIX },
        id: { gt: cursor, lte: newest.id }
      },
      select: { id: true },
      take: batchSize,
      orderBy: { id: 'asc' }
    })
    if (!users.length) break

    for (const user of users) {
      scanned += 1
      try {
        const result = await purgeAccountTombstone(user.id)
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
    cursor = users.at(-1).id
  }
  return { scanned, finalized, pending, failed }
}
