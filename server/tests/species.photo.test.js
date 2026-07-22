import { Readable } from 'node:stream'
import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const dependencies = vi.hoisted(() => ({
  prisma: {
    birdSpecies: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn()
    },
    speciesPhoto: {
      findUnique: vi.fn()
    }
  },
  minioClient: {
    getObject: vi.fn()
  }
}))

vi.mock('../src/db/prisma.js', () => ({ default: dependencies.prisma }))
vi.mock('../src/db/minio.js', () => ({
  BUCKET: 'birdora-test',
  minioClient: dependencies.minioClient
}))

import { errorHandler } from '../src/middlewares/error.js'
import { createSpeciesRouter } from '../src/modules/species/species.routes.js'
import * as speciesService from '../src/modules/species/species.service.js'

const photoRecord = {
  speciesId: 7,
  objectKey: 'species/7/photo.jpg',
  mimeType: 'image/jpeg',
  size: 4,
  width: 1200,
  height: 800,
  contentHash: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  sourceUrl: 'https://images.example.test/species/7',
  author: 'Bird Photographer',
  licenseCode: 'CC-BY-4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  createdAt: new Date('2026-07-22T00:00:00Z'),
  updatedAt: new Date('2026-07-22T00:00:00Z')
}

function speciesRecord(photo = null) {
  return {
    id: 7,
    speciesCode: 'leswhi1',
    comName: '栗树鸭',
    sciName: 'Dendrocygna javanica',
    familyComName: '鸭科',
    orderName: '雁形目',
    taxonOrder: 1,
    aiClassIndex: null,
    createdAt: new Date('2026-07-22T00:00:00Z'),
    photo
  }
}

function createTestApp(photoRateLimit = (req, res, next) => next()) {
  const app = express()
  app.use('/api/species', createSpeciesRouter({ photoRateLimit }))
  app.use(errorHandler)
  return app
}

describe('species photo resource layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('serializes public photo metadata without leaking storage fields', async () => {
    dependencies.prisma.birdSpecies.findMany.mockResolvedValue([speciesRecord(photoRecord)])
    dependencies.prisma.birdSpecies.count.mockResolvedValue(1)

    const result = await speciesService.list({ page: 1, size: 20 })
    const item = result.items[0]

    expect(dependencies.prisma.birdSpecies.findMany).toHaveBeenCalledWith(expect.objectContaining({
      include: { photo: true }
    }))
    expect(item.imageUrl).toBe('/species/7/photo?v=aaaaaaaaaaaa')
    expect(item.hasPhoto).toBe(true)
    expect(item.imageAttribution).toEqual({
      author: photoRecord.author,
      sourceUrl: photoRecord.sourceUrl,
      licenseCode: photoRecord.licenseCode,
      licenseUrl: photoRecord.licenseUrl
    })
    expect(item).not.toHaveProperty('photo')
    expect(JSON.stringify(item)).not.toContain(photoRecord.objectKey)
    expect(JSON.stringify(item)).not.toContain(photoRecord.contentHash)
  })

  it('clamps list size and hot limit before passing them to Prisma', async () => {
    dependencies.prisma.birdSpecies.findMany.mockResolvedValue([])
    dependencies.prisma.birdSpecies.count.mockResolvedValue(0)

    await speciesService.list({ page: -3, size: -20 })
    expect(dependencies.prisma.birdSpecies.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
      take: 1,
      skip: 0
    }))

    await speciesService.list({ page: 2, size: 1000 })
    expect(dependencies.prisma.birdSpecies.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
      take: 100,
      skip: 100
    }))

    await speciesService.list({ page: Number.MAX_SAFE_INTEGER, size: 100 })
    expect(dependencies.prisma.birdSpecies.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
      take: 100,
      skip: 999900
    }))

    await speciesService.hot(-4)
    expect(dependencies.prisma.birdSpecies.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ take: 1 }))
  })

  it('normalizes string keywords and ignores structured query values', async () => {
    dependencies.prisma.birdSpecies.findMany.mockResolvedValue([])
    dependencies.prisma.birdSpecies.count.mockResolvedValue(0)

    await speciesService.list({ keyword: ['栗树鸭'] })
    expect(dependencies.prisma.birdSpecies.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: {} }))

    const longKeyword = `  ${'a'.repeat(120)}  `
    await speciesService.list({ keyword: longKeyword })
    expect(dependencies.prisma.birdSpecies.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
      where: {
        OR: [
          { comName: { contains: 'a'.repeat(100) } },
          { sciName: { contains: 'a'.repeat(100), mode: 'insensitive' } }
        ]
      }
    }))
  })

  it('keeps list, hot and detail responses compatible when no photo row exists', async () => {
    dependencies.prisma.birdSpecies.findMany.mockResolvedValue([speciesRecord()])
    dependencies.prisma.birdSpecies.count.mockResolvedValue(1)
    dependencies.prisma.birdSpecies.findUnique.mockResolvedValue(speciesRecord())

    const [listed, hot, detail] = await Promise.all([
      speciesService.list({}),
      speciesService.hot(),
      speciesService.getById('7')
    ])

    for (const item of [listed.items[0], hot[0], detail]) {
      expect(item).toMatchObject({ imageUrl: null, hasPhoto: false, imageAttribution: null })
    }
  })

  it('streams a photo with public cache, nosniff, length and attribution-safe ETag headers', async () => {
    const limiter = vi.fn((req, res, next) => next())
    dependencies.prisma.speciesPhoto.findUnique.mockResolvedValue(photoRecord)
    dependencies.minioClient.getObject.mockResolvedValue(Readable.from(Buffer.from('bird')))

    const response = await request(createTestApp(limiter)).get('/api/species/7/photo')

    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toMatch(/^image\/jpeg/)
    expect(response.headers['cache-control']).toBe('public, max-age=86400, stale-while-revalidate=604800')
    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(response.headers['content-length']).toBe('4')
    expect(response.headers.etag).toBe(`"${photoRecord.contentHash}"`)
    expect(response.body).toEqual(Buffer.from('bird'))
    expect(limiter).toHaveBeenCalledOnce()
    expect(dependencies.minioClient.getObject).toHaveBeenCalledWith('birdora-test', photoRecord.objectKey)
  })

  it('returns 304 without opening MinIO when the photo ETag is fresh', async () => {
    dependencies.prisma.speciesPhoto.findUnique.mockResolvedValue(photoRecord)

    const response = await request(createTestApp())
      .get('/api/species/7/photo')
      .set('If-None-Match', `"${photoRecord.contentHash}"`)

    expect(response.status).toBe(304)
    expect(response.headers.etag).toBe(`"${photoRecord.contentHash}"`)
    expect(dependencies.minioClient.getObject).not.toHaveBeenCalled()
  })

  it('turns a pre-byte stream failure into an uncacheable JSON error', async () => {
    const failingStream = new Readable({
      read() { this.destroy(new Error('storage interrupted')) }
    })
    dependencies.prisma.speciesPhoto.findUnique.mockResolvedValue(photoRecord)
    dependencies.minioClient.getObject.mockResolvedValue(failingStream)

    const response = await request(createTestApp()).get('/api/species/7/photo')

    expect(response.status).toBe(500)
    expect(response.headers['content-type']).toMatch(/^application\/json/)
    expect(response.headers['cache-control']).toBe('no-store')
    expect(response.headers.etag).not.toBe(`"${photoRecord.contentHash}"`)
  })

  it('validates IDs and maps missing database or object-storage photos to 404', async () => {
    const app = createTestApp()

    const invalid = await request(app).get('/api/species/not-an-id/photo')
    expect(invalid.status).toBe(400)
    expect(invalid.body.message).toBe('鸟种编号无效')
    expect(dependencies.prisma.speciesPhoto.findUnique).not.toHaveBeenCalled()

    dependencies.prisma.speciesPhoto.findUnique.mockResolvedValueOnce(null)
    const missingRow = await request(app).get('/api/species/7/photo')
    expect(missingRow.status).toBe(404)
    expect(missingRow.body.message).toBe('鸟种照片不存在')

    dependencies.prisma.speciesPhoto.findUnique.mockResolvedValueOnce(photoRecord)
    dependencies.minioClient.getObject.mockRejectedValueOnce(Object.assign(new Error('missing'), { code: 'NoSuchKey' }))
    const missingObject = await request(app).get('/api/species/7/photo')
    expect(missingObject.status).toBe(404)
    expect(missingObject.body.message).toBe('鸟种照片不存在')
  })
})
