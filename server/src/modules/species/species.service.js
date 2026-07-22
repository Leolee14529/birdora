import { BUCKET, minioClient } from '../../db/minio.js'
import prisma from '../../db/prisma.js'
import { AppError } from '../../utils/appError.js'

const PHOTO_RELATION = Object.freeze({ photo: true })
const MISSING_OBJECT_CODES = new Set(['NoSuchKey', 'NoSuchObject', 'NotFound', 'XMinioInvalidObjectName'])

function boundedInteger(value, fallback, max = Number.MAX_SAFE_INTEGER) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(Math.max(Math.trunc(parsed), 1), max)
}

function normalizeKeyword(value) {
  return typeof value === 'string' ? value.trim().slice(0, 100) : ''
}

function parseSpeciesId(value) {
  const id = Number(value)
  if (!Number.isSafeInteger(id) || id <= 0) throw new AppError('鸟种编号无效', 400)
  return id
}

function photoAttribution(photo) {
  if (!photo) return null
  return {
    author: photo.author,
    sourceUrl: photo.sourceUrl,
    licenseCode: photo.licenseCode,
    licenseUrl: photo.licenseUrl
  }
}

function serializeSpecies(record) {
  const { photo, ...species } = record
  const hasPhoto = Boolean(photo)
  const version = hasPhoto ? encodeURIComponent(photo.contentHash.slice(0, 12)) : ''
  return {
    ...species,
    imageUrl: hasPhoto ? `/species/${species.id}/photo?v=${version}` : null,
    hasPhoto,
    imageAttribution: photoAttribution(photo)
  }
}

function isMissingObject(error) {
  return MISSING_OBJECT_CODES.has(error?.code) || error?.statusCode === 404
}

export async function list({ keyword, page = 1, size = 20 }) {
  const searchKeyword = normalizeKeyword(keyword)
  const where = searchKeyword
    ? {
        OR: [
          { comName: { contains: searchKeyword } },
          { sciName: { contains: searchKeyword, mode: 'insensitive' } }
        ]
      }
    : {}
  const take = boundedInteger(size, 20, 100)
  const currentPage = boundedInteger(page, 1, 10000)
  const skip = (currentPage - 1) * take
  const [records, total] = await Promise.all([
    prisma.birdSpecies.findMany({
      where,
      take,
      skip,
      orderBy: [{ taxonOrder: 'asc' }, { id: 'asc' }],
      include: PHOTO_RELATION
    }),
    prisma.birdSpecies.count({ where })
  ])
  return { items: records.map(serializeSpecies), total, page: currentPage, size: take }
}

export async function getById(value) {
  const id = parseSpeciesId(value)
  const species = await prisma.birdSpecies.findUnique({ where: { id }, include: PHOTO_RELATION })
  if (!species) throw new AppError('鸟种不存在', 404)
  return serializeSpecies(species)
}

export async function hot(limit = 10) {
  const records = await prisma.birdSpecies.findMany({
    take: boundedInteger(limit, 10, 50),
    orderBy: [{ taxonOrder: 'asc' }, { id: 'asc' }],
    include: PHOTO_RELATION
  })
  return records.map(serializeSpecies)
}

export async function getPhotoMetadata(value) {
  const speciesId = parseSpeciesId(value)
  const photo = await prisma.speciesPhoto.findUnique({ where: { speciesId } })
  if (!photo) throw new AppError('鸟种照片不存在', 404)

  return {
    speciesId,
    objectKey: photo.objectKey,
    mimeType: photo.mimeType,
    size: photo.size,
    etag: photo.contentHash
  }
}

export async function openPhotoStream(photo) {
  try {
    const stream = await minioClient.getObject(BUCKET, photo.objectKey)
    return stream
  } catch (error) {
    if (isMissingObject(error)) {
      console.warn('[SPECIES_PHOTO_MISSING_OBJECT]', { speciesId: photo.speciesId })
      throw new AppError('鸟种照片不存在', 404)
    }
    throw error
  }
}
