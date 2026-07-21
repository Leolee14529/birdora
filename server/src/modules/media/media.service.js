import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { minioClient, publicMinioClient, BUCKET, ensureBucket } from '../../db/minio.js'
import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_IMAGE_PIXELS = 25_000_000
const PRIVATE_MEDIA_TTL_MS = 24 * 60 * 60 * 1000
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ALLOWED_DECODED_FORMATS = new Set(['jpeg', 'png', 'webp'])
const MULTIPART_PURPOSES = new Set(['recognition', 'diary-draft'])
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const MEDIA_DELETE_PENDING_PURPOSE = 'observation-delete-pending'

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
    return await image
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer()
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

async function persistSanitizedImage(userId, purpose, buffer) {
  await ensureBucket()
  const objectKey = `${userId}/${purpose}/${Date.now()}-${randomUUID().slice(0, 8)}.jpg`
  await minioClient.putObject(BUCKET, objectKey, buffer, buffer.length, { 'Content-Type': 'image/jpeg' })
  try {
    const media = await prisma.mediaAsset.create({
      data: {
        userId,
        objectKey,
        type: 'image',
        purpose,
        expiresAt: expiresInOneDay(),
        mimeType: 'image/jpeg',
        size: buffer.length
      }
    })
    return serializeMedia(media)
  } catch (error) {
    try {
      await minioClient.removeObject(BUCKET, objectKey)
    } catch {
      console.error('[MEDIA_ORPHAN_CLEANUP_FAILED]')
    }
    throw error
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

export async function presign(userId, data = {}) {
  if (data.type && data.type !== 'image') throw new AppError('仅支持图片上传', 400)
  const objectKey = `${userId}/avatar-draft/${Date.now()}-${randomUUID().slice(0, 8)}.upload`
  await ensureBucket()
  const uploadUrl = await publicMinioClient.presignedPutObject(BUCKET, objectKey, 10 * 60)
  return { uploadUrl, objectKey }
}

async function streamToBuffer(stream) {
  const chunks = []
  let size = 0
  for await (const chunk of stream) {
    size += chunk.length
    if (size > MAX_IMAGE_BYTES) {
      if (typeof stream.destroy === 'function') stream.destroy()
      throw new AppError('图片不能超过 10MB', 413)
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

// 兼容现有头像预签名上传。该入口不允许绑定日记或帖子，并在登记前重新解码、转码。
export async function create(userId, data = {}) {
  if (data.observationId !== undefined || data.postId !== undefined) {
    throw new AppError('媒体关联必须通过对应业务接口完成', 400)
  }
  if (!data.objectKey || !String(data.objectKey).startsWith(`${userId}/avatar-draft/`)) {
    throw new AppError('无权登记该媒体文件', 403)
  }
  if (data.type && data.type !== 'image') throw new AppError('仅支持图片上传', 400)
  if (data.mimeType) assertImageType(data.mimeType)

  let original
  try {
    const stream = await minioClient.getObject(BUCKET, data.objectKey)
    original = await streamToBuffer(stream)
  } catch (error) {
    if (error instanceof AppError) throw error
    throw new AppError('上传图片不存在或不可读取', 400)
  }
  const buffer = await sanitizeImage(original)
  await minioClient.putObject(BUCKET, data.objectKey, buffer, buffer.length, { 'Content-Type': 'image/jpeg' })
  const media = await prisma.mediaAsset.create({
    data: {
      userId,
      objectKey: data.objectKey,
      type: 'image',
      purpose: 'avatar-draft',
      expiresAt: expiresInOneDay(),
      mimeType: 'image/jpeg',
      size: buffer.length
    }
  })
  return serializeMedia(media)
}

export async function getPrivateContent(userId, publicId) {
  if (!UUID_PATTERN.test(String(publicId || ''))) throw new AppError('媒体不存在', 404)
  const media = await prisma.mediaAsset.findFirst({
    where: {
      publicId,
      userId,
      purpose: { not: MEDIA_DELETE_PENDING_PURPOSE },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
    }
  })
  if (!media) throw new AppError('媒体不存在', 404)
  const stream = await minioClient.getObject(BUCKET, media.objectKey)
  return { stream, mimeType: media.mimeType, size: media.size }
}

export async function getAvatarContent(id) {
  const mediaId = Number(id)
  if (!Number.isInteger(mediaId) || mediaId <= 0) throw new AppError('头像不存在', 404)
  const owner = await prisma.user.findFirst({
    where: { avatarMediaId: mediaId },
    select: { avatarMedia: { select: { objectKey: true, type: true, mimeType: true, size: true } } }
  })
  if (!owner?.avatarMedia || owner.avatarMedia.type !== 'image') throw new AppError('头像不存在', 404)
  const stream = await minioClient.getObject(BUCKET, owner.avatarMedia.objectKey)
  return { stream, mimeType: owner.avatarMedia.mimeType, size: owner.avatarMedia.size }
}

export async function deleteObject(objectKey) {
  await minioClient.removeObject(BUCKET, objectKey)
}

export async function purgePendingMedia(items) {
  let removed = 0
  let failed = 0
  for (const item of items) {
    try {
      await deleteObject(item.objectKey)
      const result = await prisma.mediaAsset.deleteMany({
        where: {
          id: item.id,
          userId: item.userId,
          purpose: MEDIA_DELETE_PENDING_PURPOSE,
          observationId: null
        }
      })
      if (result.count === 1) removed += 1
      else failed += 1
    } catch {
      failed += 1
      console.error('[MEDIA_CLEANUP_FAILED]', { mediaId: item.id })
    }
  }
  return { removed, failed }
}
