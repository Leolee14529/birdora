import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import config from '../../config/index.js'
import {
  minioClient,
  BUCKET,
  ensureBucket
} from '../../db/minio.js'
import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'
import { lockActiveUser } from '../user/accountState.js'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_IMAGE_PIXELS = 12_000_000
const MAX_MEDIA_ASSETS_PER_USER = 500
const MAX_MEDIA_BYTES_PER_USER = 2 * 1024 * 1024 * 1024
const PRIVATE_MEDIA_TTL_MS = 24 * 60 * 60 * 1000
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ALLOWED_DECODED_FORMATS = new Set(['jpeg', 'png', 'webp'])
const MULTIPART_PURPOSES = new Set(['recognition', 'diary-draft', 'avatar-draft'])
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const MEDIA_DELETE_PENDING_PURPOSE = 'observation-delete-pending'
export const ACCOUNT_DELETE_PENDING_PURPOSE = 'account-delete-pending'
export const AVATAR_DELETE_PENDING_PURPOSE = 'avatar-delete-pending'
export const EXPIRY_DELETE_PENDING_PURPOSE = 'expiry-delete-pending'
export const RECOGNITION_TASK_PURPOSE = 'recognition-task'
export const MEDIA_UPLOAD_STAGED_PURPOSE = 'upload-staged'
export const OBJECT_DELETE_CLAIMED_PURPOSE = 'object-delete-claimed'

const AUTOMATIC_DELETE_PURPOSES = new Set([
  MEDIA_DELETE_PENDING_PURPOSE,
  ACCOUNT_DELETE_PENDING_PURPOSE,
  AVATAR_DELETE_PENDING_PURPOSE,
  EXPIRY_DELETE_PENDING_PURPOSE,
  OBJECT_DELETE_CLAIMED_PURPOSE
])

const NON_READABLE_PURPOSES = [
  MEDIA_DELETE_PENDING_PURPOSE,
  ACCOUNT_DELETE_PENDING_PURPOSE,
  AVATAR_DELETE_PENDING_PURPOSE,
  EXPIRY_DELETE_PENDING_PURPOSE,
  MEDIA_UPLOAD_STAGED_PURPOSE,
  OBJECT_DELETE_CLAIMED_PURPOSE
]

function contentUrl(publicId) {
  return `/api/media/content/${publicId}`
}

export function serializeMedia(media) {
  if (!media) return null
  const stableUrl = contentUrl(media.publicId)
  return {
    id: media.id,
    publicId: media.publicId,
    url: stableUrl,
    publicUrl: stableUrl,
    contentUrl: stableUrl,
    type: media.type,
    purpose: media.purpose,
    expiresAt: media.expiresAt,
    mimeType: media.mimeType,
    size: media.size,
    observationId: media.observationId,
    createdAt: media.createdAt
  }
}

async function sanitizeImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) throw new AppError('请选择图片', 400)
  if (buffer.length > MAX_IMAGE_BYTES) throw new AppError('图片不能超过 10MB', 413)
  try {
    const image = sharp(buffer, { failOn: 'error', limitInputPixels: MAX_IMAGE_PIXELS })
    const metadata = await image.metadata()
    if (!ALLOWED_DECODED_FORMATS.has(metadata.format)) {
      throw new AppError('仅支持 JPG、PNG 或 WebP 图片', 400)
    }
    const sanitized = await image
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer()
    if (sanitized.length > MAX_IMAGE_BYTES) throw new AppError('图片处理后仍超过 10MB', 413)
    return sanitized
  } catch (error) {
    if (error instanceof AppError) throw error
    throw new AppError('图片已损坏或格式不受支持', 400)
  }
}

function assertImageType(mimeType) {
  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
    throw new AppError('仅支持 JPG、PNG 或 WebP 图片', 400)
  }
}

function expiresInOneDay(databaseNow) {
  const epoch = databaseNow instanceof Date ? databaseNow.getTime() : Number.NaN
  if (!Number.isFinite(epoch)) throw new AppError('数据库时间不可用，请稍后重试', 503)
  return new Date(epoch + PRIVATE_MEDIA_TTL_MS)
}

async function persistSanitizedImage(userId, purpose, buffer) {
  await ensureBucket()
  const objectKey = `${userId}/${purpose}/${randomUUID()}.jpg`
  const staged = await prisma.$transaction(async (tx) => {
    await lockActiveUser(tx, userId)
    // user 行锁让同账号并发上传的配额检查与 staged 创建线性化。
    const usage = await tx.mediaAsset.aggregate({
      where: { userId },
      _count: { id: true },
      _sum: { size: true }
    })
    const assetCount = usage._count.id
    const storedBytes = usage._sum.size || 0
    if (assetCount >= MAX_MEDIA_ASSETS_PER_USER
      || storedBytes + buffer.length > MAX_MEDIA_BYTES_PER_USER) {
      throw new AppError('私人媒体存储空间已满，请先清理旧记录', 409)
    }
    return tx.mediaAsset.create({
      data: {
        userId,
        objectKey,
        type: 'image',
        purpose: MEDIA_UPLOAD_STAGED_PURPOSE,
        // upload-staged 是跨 PostgreSQL/MinIO 的 durable writer marker，不能
        // 依赖租约自动删除。只有 drain/kill writer 并撤销旧写凭据后的专用
        // reconcile 才能移除。
        expiresAt: null,
        mimeType: 'image/jpeg',
        size: buffer.length
      }
    })
  })

  try {
    await minioClient.putObject(
      BUCKET,
      objectKey,
      buffer,
      buffer.length,
      { 'Content-Type': 'image/jpeg' }
    )

    const media = await prisma.$transaction(async (tx) => {
      const activeUser = await lockActiveUser(tx, userId)
      const activated = await tx.mediaAsset.updateMany({
        where: {
          id: staged.id,
          userId,
          objectKey,
          purpose: MEDIA_UPLOAD_STAGED_PURPOSE,
          observationId: null,
          postId: null,
          avatarFor: null,
          expiresAt: null
        },
        data: { purpose, expiresAt: expiresInOneDay(activeUser.databaseNow) }
      })
      if (activated.count !== 1) throw new AppError('上传任务已失效，请重试', 409)
      const activatedMedia = await tx.mediaAsset.findUnique({ where: { id: staged.id } })
      if (!activatedMedia) throw new AppError('上传任务已失效，请重试', 409)
      return activatedMedia
    })
    return serializeMedia(media)
  } catch (error) {
    // 不删除、不改写 staged marker。即使 writer 被 SIGSTOP 任意久后恢复，
    // 迟到 PUT 仍有数据库指针；账号 tombstone 会令条件激活失败。
    throw error
  }
}

export async function upload(userId, file, purpose) {
  if (config.maintenanceMode) throw new AppError('系统维护中，请稍后重试', 503)
  if (!MULTIPART_PURPOSES.has(purpose)) throw new AppError('媒体用途不受支持', 400)
  if (!file?.buffer) throw new AppError('请选择图片', 400)
  assertImageType(file.mimetype)
  if (file.size > MAX_IMAGE_BYTES || file.buffer.length > MAX_IMAGE_BYTES) {
    throw new AppError('图片不能超过 10MB', 413)
  }
  const buffer = await sanitizeImage(file.buffer)
  return persistSanitizedImage(userId, purpose, buffer)
}

export async function presign() {
  throw new AppError('预签名直传已停用，请使用受校验的图片上传接口', 410)
}

// 保留旧路由仅用于给旧客户端返回可识别的升级错误，不再登记外部直传对象。
export async function create() {
  throw new AppError('媒体登记接口已停用，请使用受校验的图片上传接口', 410)
}

export async function getPrivateContent(userId, publicId) {
  if (!UUID_PATTERN.test(String(publicId || ''))) throw new AppError('媒体不存在', 404)
  const media = await prisma.mediaAsset.findFirst({
    where: {
      publicId,
      userId,
      purpose: { notIn: NON_READABLE_PURPOSES },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
    }
  })
  if (!media) throw new AppError('媒体不存在', 404)
  const stream = await minioClient.getObject(BUCKET, media.objectKey)
  return { stream, mimeType: media.mimeType, size: media.size }
}

async function deleteObject(objectKey) {
  await minioClient.removeObject(BUCKET, objectKey)
}

// 历史登记接口允许同一 objectKey 出现多行。所有删除流程必须走同一个
// PostgreSQL advisory lock：若还有其他引用，只删当前行；仅最后一个引用
// 会被短事务改为唯一 claimed 状态，再在事务外删对象，避免长事务超时。
export async function purgeClaimedMedia(item, claimWhere, { beforeDelete } = {}) {
  // 正向 exact-purpose allowlist：拒绝 Prisma `{ in/not/notIn }` 等宽条件，
  // 使普通入口不可能在未来误包含 upload-staged。
  if (typeof claimWhere?.purpose !== 'string'
    || !AUTOMATIC_DELETE_PURPOSES.has(claimWhere.purpose)) {
    throw new AppError('媒体清理状态不受支持', 409)
  }
  const claimedUntil = new Date(Date.now() + 5 * 60 * 1000)
  const prepared = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${item.objectKey}, 0))`
    const exactWhere = { ...claimWhere, id: item.id, objectKey: item.objectKey }
    const current = await tx.mediaAsset.findFirst({
      where: exactWhere,
      select: { id: true, userId: true }
    })
    if (!current) return { removed: false, objectDeleted: false }

    const crossOwnerReference = await tx.mediaAsset.findFirst({
      where: {
        objectKey: item.objectKey,
        id: { not: item.id },
        userId: { not: current.userId }
      },
      select: { id: true, userId: true }
    })
    if (crossOwnerReference) {
      // 历史跨 owner 重复键的内容归属不可证明。保留当前指针并 fail
      // closed，必须在生产副本审计后人工处理。
      throw new AppError('跨账号媒体对象冲突，已停止自动清理', 409)
    }
    const sameOwnerReference = await tx.mediaAsset.findFirst({
      where: {
        objectKey: item.objectKey,
        id: { not: item.id },
        userId: current.userId
      },
      select: { id: true }
    })
    if (sameOwnerReference) {
      if (beforeDelete) await beforeDelete(tx)
      const deleted = await tx.mediaAsset.deleteMany({ where: exactWhere })
      if (deleted.count !== 1) throw new AppError('媒体清理状态已变更', 409)
      return { removed: true, objectDeleted: false, finalizeObject: false }
    }

    const claimed = await tx.mediaAsset.updateMany({
      where: exactWhere,
      data: { purpose: OBJECT_DELETE_CLAIMED_PURPOSE, expiresAt: claimedUntil }
    })
    if (claimed.count !== 1) return { removed: false, objectDeleted: false, finalizeObject: false }
    return { removed: false, objectDeleted: false, finalizeObject: true }
  })

  if (!prepared.finalizeObject) return prepared

  // 不在 Prisma interactive transaction 内等待对象存储；失败时 claimed 行
  // 和完整 objectKey 会保留，租约到期后由 cron 重试。
  await deleteObject(item.objectKey)
  const finalized = await prisma.$transaction(async (tx) => {
    if (beforeDelete) await beforeDelete(tx)
    return tx.mediaAsset.deleteMany({
      where: {
        id: item.id,
        objectKey: item.objectKey,
        purpose: OBJECT_DELETE_CLAIMED_PURPOSE,
        expiresAt: claimedUntil
      }
    })
  })
  return {
    removed: finalized.count === 1,
    objectDeleted: true,
    finalizeObject: false
  }
}

export async function purgePendingMedia(
  items,
  purpose = MEDIA_DELETE_PENDING_PURPOSE,
  { maxItems = items.length, deadlineAt = Infinity } = {}
) {
  if (typeof purpose !== 'string' || !AUTOMATIC_DELETE_PURPOSES.has(purpose)) {
    throw new AppError('媒体清理状态不受支持', 409)
  }
  let removed = 0
  let failed = 0
  const boundedItems = items.slice(0, Math.max(0, Number(maxItems) || 0))
  for (const item of boundedItems) {
    if (Date.now() >= deadlineAt) break
    try {
      const result = await purgeClaimedMedia(item, {
        id: item.id,
        userId: item.userId,
        purpose,
        observationId: null,
        postId: null,
        avatarFor: null
      })
      if (result.removed) removed += 1
    } catch {
      failed += 1
      console.error('[MEDIA_CLEANUP_FAILED]', { mediaId: item.id })
    }
  }
  return { removed, failed }
}
