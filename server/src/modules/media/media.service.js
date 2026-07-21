import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import {
  minioClient,
  BUCKET,
  ensureBucket,
  MINIO_REQUEST_TIMEOUT_MS
} from '../../db/minio.js'
import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'
import { lockActiveUser } from '../user/accountState.js'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_IMAGE_PIXELS = 12_000_000
const MAX_MEDIA_ASSETS_PER_USER = 500
const MAX_MEDIA_BYTES_PER_USER = 2 * 1024 * 1024 * 1024
const PRIVATE_MEDIA_TTL_MS = 24 * 60 * 60 * 1000
const UPLOAD_STAGE_LEASE_MS = Math.max(5 * 60 * 1000, MINIO_REQUEST_TIMEOUT_MS + 60 * 1000)
const UPLOAD_STAGE_HEARTBEAT_MS = 30 * 1000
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

function expiresInOneDay() {
  return new Date(Date.now() + PRIVATE_MEDIA_TTL_MS)
}

function uploadLeaseExpiry() {
  return new Date(Date.now() + UPLOAD_STAGE_LEASE_MS)
}

function startUploadLeaseHeartbeat(userId, mediaId) {
  const timer = setInterval(() => {
    prisma.mediaAsset.updateMany({
      where: { id: mediaId, userId, purpose: MEDIA_UPLOAD_STAGED_PURPOSE },
      data: { expiresAt: uploadLeaseExpiry() }
    }).catch((error) => {
      console.error('[MEDIA_UPLOAD_LEASE_REFRESH_FAILED]', { name: error?.name || 'Error' })
    })
  }, UPLOAD_STAGE_HEARTBEAT_MS)
  timer.unref?.()
  return () => clearInterval(timer)
}

async function persistSanitizedImage(userId, purpose, buffer) {
  await ensureBucket()
  const objectKey = `${userId}/${purpose}/${Date.now()}-${randomUUID().slice(0, 8)}.jpg`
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
        expiresAt: uploadLeaseExpiry(),
        mimeType: 'image/jpeg',
        size: buffer.length
      }
    })
  })

  const stopHeartbeat = startUploadLeaseHeartbeat(userId, staged.id)
  try {
    await minioClient.putObject(
      BUCKET,
      objectKey,
      buffer,
      buffer.length,
      { 'Content-Type': 'image/jpeg' }
    )

    const media = await prisma.$transaction(async (tx) => {
      await lockActiveUser(tx, userId)
      const activated = await tx.mediaAsset.updateMany({
        where: {
          id: staged.id,
          userId,
          purpose: MEDIA_UPLOAD_STAGED_PURPOSE,
          observationId: null,
          postId: null,
          avatarFor: null,
          expiresAt: { gt: new Date() }
        },
        data: { purpose, expiresAt: expiresInOneDay() }
      })
      if (activated.count !== 1) throw new AppError('上传任务已失效，请重试', 409)
      const activatedMedia = await tx.mediaAsset.findUnique({ where: { id: staged.id } })
      if (!activatedMedia) throw new AppError('上传任务已失效，请重试', 409)
      return activatedMedia
    })
    return serializeMedia(media)
  } catch (error) {
    try {
      // putObject 的网络请求有硬超时。失败后仍不立刻删除指针：把 staged
      // 租约延长到硬超时之外，由 cron 在宽限期后幂等删除对象再删行。
      // 这样即便请求恰好在失败边界完成，也不会出现无数据库指针的对象。
      await prisma.mediaAsset.updateMany({
        where: {
          id: staged.id,
          userId,
          purpose: MEDIA_UPLOAD_STAGED_PURPOSE,
          observationId: null,
          postId: null,
          avatarFor: null
        },
        data: { expiresAt: uploadLeaseExpiry() }
      })
    } catch {
      // 原始 staged 行仍保留完整 objectKey 和初始租约，cron 可在重启后重试。
      console.error('[MEDIA_STAGED_LEASE_REFRESH_FAILED]', { mediaId: staged.id })
    }
    throw error
  } finally {
    stopHeartbeat()
  }
}

export async function upload(userId, file, purpose) {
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

export async function deleteObject(objectKey) {
  await minioClient.removeObject(BUCKET, objectKey)
}

// 历史登记接口允许同一 objectKey 出现多行。所有删除流程必须走同一个
// PostgreSQL advisory lock：若还有其他引用，只删当前行；仅最后一个引用
// 会被短事务改为唯一 claimed 状态，再在事务外删对象，避免长事务超时。
export async function purgeClaimedMedia(item, claimWhere, { beforeDelete } = {}) {
  const claimedUntil = new Date(Date.now() + 5 * 60 * 1000)
  const prepared = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${item.objectKey}, 0))`
    const exactWhere = {
      id: item.id,
      objectKey: item.objectKey,
      ...claimWhere
    }
    const current = await tx.mediaAsset.findFirst({ where: exactWhere, select: { id: true } })
    if (!current) return { removed: false, objectDeleted: false }

    const otherReferences = await tx.mediaAsset.count({
      where: { objectKey: item.objectKey, id: { not: item.id } }
    })
    if (otherReferences > 0) {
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

export async function purgePendingMedia(items, purpose = MEDIA_DELETE_PENDING_PURPOSE) {
  let removed = 0
  let failed = 0
  for (const item of items) {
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
