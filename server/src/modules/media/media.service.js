import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { minioClient, publicMinioClient, BUCKET, ensureBucket } from '../../db/minio.js'
import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'

const EXT_BY_TYPE = { image: 'jpg', audio: 'mp3' }
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export async function upload(userId, file, purpose = 'general') {
  if (!file?.buffer) throw new AppError('请选择图片', 400)
  if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) throw new AppError('仅支持 JPG、PNG 或 WebP 图片', 400)
  let buffer
  try {
    buffer = await sharp(file.buffer, { failOn: 'error', limitInputPixels: 25_000_000 })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer()
  } catch {
    throw new AppError('图片已损坏或格式不受支持', 400)
  }
  await ensureBucket()
  const objectKey = `${userId}/${Date.now()}-${randomUUID().slice(0, 8)}.jpg`
  await minioClient.putObject(BUCKET, objectKey, buffer, buffer.length, { 'Content-Type': 'image/jpeg' })
  const expiresAt = purpose === 'recognition' ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null
  let media = await prisma.mediaAsset.create({
    data: { userId, objectKey, type: 'image', purpose, expiresAt, mimeType: 'image/jpeg', size: buffer.length }
  })
  media = await prisma.mediaAsset.update({
    where: { id: media.id }, data: { url: `/api/media/public/${media.publicId}` }
  })
  return serializeMedia(media)
}

function serializeMedia(media) {
  return { ...media, publicUrl: `/api/media/public/${media.publicId}` }
}

export async function presign(userId, { filename, type }) {
  const t = type || 'image'
  const ext = filename && filename.includes('.')
    ? filename.split('.').pop()
    : (EXT_BY_TYPE[t] || 'bin')
  const objectKey = `${userId}/${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`

  await ensureBucket()
  // 预签名 PUT URL，有效期 10 分钟
  const uploadUrl = await publicMinioClient.presignedPutObject(BUCKET, objectKey, 10 * 60)
  return { uploadUrl, objectKey }
}

export async function create(userId, data) {
  if (!data.objectKey) throw new AppError('缺少 objectKey')
  if (!String(data.objectKey).startsWith(`${userId}/`)) throw new AppError('无权登记该媒体文件', 403)
  // 生成可访问 URL（预签名 GET，有效期 7 天）
  const url = await publicMinioClient.presignedGetObject(BUCKET, data.objectKey, 7 * 24 * 60 * 60)
  const media = await prisma.mediaAsset.create({
    data: {
      userId,
      objectKey: data.objectKey,
      url,
      type: data.type || 'image',
      mimeType: data.mimeType || null,
      size: data.size ? Number(data.size) : null,
      observationId: data.observationId ? Number(data.observationId) : null,
      postId: data.postId ? Number(data.postId) : null
    }
  })
  return serializeMedia(media)
}

export async function getPublicContent(publicId) {
  const media = await prisma.mediaAsset.findUnique({ where: { publicId } })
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
  await minioClient.removeObject(BUCKET, objectKey).catch(() => {})
}
