import prisma from '../../db/prisma.js'
import config, { assertProductionConfig } from '../../config/index.js'
import { minioClient, BUCKET, MINIO_REQUEST_TIMEOUT_MS } from '../../db/minio.js'
import { z } from 'zod'

const FAILURE = new Set(['INVALID_IMAGE', 'NO_BIRD', 'NO_SUPPORTED_SPECIES', 'MODEL_TIMEOUT', 'SERVICE_UNAVAILABLE'])
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_AI_RESPONSE_BYTES = 256 * 1024
const STALE_PROCESSING_MS = MINIO_REQUEST_TIMEOUT_MS + 30_000 + 30_000
const inferenceResponseSchema = z.object({
  modelVersion: z.string().trim().min(1).max(100).optional(),
  candidates: z.array(z.object({
    classIndex: z.number().int().nonnegative(),
    confidence: z.number().finite().min(0).max(1)
  }).strict()).max(10)
}).strict()

function abortError() {
  const error = new Error('operation aborted')
  error.name = 'AbortError'
  return error
}

async function readWithAbort(reader, signal) {
  if (signal.aborted) throw abortError()
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortError())
    signal.addEventListener('abort', onAbort, { once: true })
    reader.read().then(resolve, reject).finally(() => {
      signal.removeEventListener('abort', onAbort)
    })
  })
}

async function readBoundedJson(response, controller) {
  const reader = response.body?.getReader?.()
  if (!reader) throw Object.assign(new Error('missing inference body'), { code: 'SERVICE_UNAVAILABLE' })
  const chunks = []
  let bytes = 0
  while (true) {
    const { done, value } = await readWithAbort(reader, controller.signal)
    if (done) break
    bytes += value.byteLength
    if (bytes > MAX_AI_RESPONSE_BYTES) {
      controller.abort()
      await reader.cancel().catch(() => {})
      throw Object.assign(new Error('inference response too large'), { code: 'SERVICE_UNAVAILABLE' })
    }
    chunks.push(Buffer.from(value))
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(new Error('invalid inference JSON'), { code: 'SERVICE_UNAVAILABLE' })
  }
}

async function streamToBuffer(stream) {
  const chunks = []
  let bytes = 0
  for await (const chunk of stream) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    bytes += buffer.length
    if (bytes > MAX_IMAGE_BYTES) {
      stream.destroy?.()
      throw Object.assign(new Error('image exceeds worker limit'), { code: 'INVALID_IMAGE' })
    }
    chunks.push(buffer)
  }
  return Buffer.concat(chunks)
}

async function claim() {
  return prisma.$transaction(async (tx) => {
    const now = new Date()
    const staleBefore = new Date(now.getTime() - STALE_PROCESSING_MS)
    await tx.recognitionTask.updateMany({
      where: {
        status: 'processing',
        startedAt: { lt: staleBefore },
        expiresAt: { gt: now },
        retryCount: { lt: 1 }
      },
      data: {
        status: 'pending',
        startedAt: null,
        failureCode: 'SERVICE_UNAVAILABLE',
        retryCount: { increment: 1 }
      }
    })
    await tx.recognitionTask.updateMany({
      where: {
        status: 'processing',
        startedAt: { lt: staleBefore },
        expiresAt: { gt: now },
        retryCount: { gte: 1 }
      },
      data: {
        status: 'failed',
        failureCode: 'SERVICE_UNAVAILABLE',
        completedAt: now
      }
    })
    const task = await tx.recognitionTask.findFirst({
      where: { status: 'pending', expiresAt: { gt: now } },
      orderBy: { createdAt: 'asc' }
    })
    if (!task) return null
    const updated = await tx.recognitionTask.updateMany({
      where: { id: task.id, status: 'pending' },
      data: { status: 'processing', startedAt: new Date(), failureCode: null }
    })
    return updated.count ? { ...task, status: 'processing' } : null
  })
}

async function infer(task) {
  const media = await prisma.mediaAsset.findUnique({ where: { id: task.mediaId } })
  const safeObjectKey = typeof media?.objectKey === 'string'
    && media.objectKey.startsWith(`${task.userId}/recognition/`)
    && /^[^\r\n]+\.jpg$/i.test(media.objectKey)
  if (task.status !== 'processing'
    || !(task.expiresAt instanceof Date)
    || task.expiresAt <= new Date()
    || !media
    || media.userId !== task.userId
    || media.type !== 'image'
    || media.mimeType !== 'image/jpeg'
    || !Number.isInteger(media.size)
    || media.size <= 0
    || media.size > MAX_IMAGE_BYTES
    || !['recognition', 'recognition-task'].includes(media.purpose)
    || !(media.expiresAt instanceof Date)
    || media.expiresAt <= new Date()
    || media.observationId !== null
    || media.postId !== null
    || !safeObjectKey) {
    throw Object.assign(new Error('unsafe recognition media'), { code: 'INVALID_IMAGE' })
  }
  const indexes = await prisma.birdSpecies.findMany({ where: { aiClassIndex: { not: null } }, select: { aiClassIndex: true } })
  const stream = await minioClient.getObject(BUCKET, media.objectKey)
  const image = await streamToBuffer(stream)
  const form = new FormData()
  form.append('file', new Blob([image], { type: media.mimeType || 'image/jpeg' }), 'bird.jpg')
  form.append('allowed_class_indexes', JSON.stringify(indexes.map((x) => x.aiClassIndex)))
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30000)
  let response
  let body
  try {
    response = await fetch(`${config.ai.serviceUrl}/infer`, { method: 'POST', body: form, signal: controller.signal })
    body = await readBoundedJson(response, controller)
  } catch (error) {
    if (error.code) throw error
    throw Object.assign(error, { code: error.name === 'AbortError' ? 'MODEL_TIMEOUT' : 'SERVICE_UNAVAILABLE' })
  } finally {
    clearTimeout(timer)
  }
  if (!response.ok) throw Object.assign(new Error(body.message || 'inference failed'), { code: body.code || 'INTERNAL_ERROR' })
  const parsed = inferenceResponseSchema.safeParse(body)
  if (!parsed.success) throw Object.assign(new Error('invalid inference response'), { code: 'SERVICE_UNAVAILABLE' })
  const classIndexes = parsed.data.candidates.map((x) => x.classIndex)
  const species = await prisma.birdSpecies.findMany({ where: { aiClassIndex: { in: classIndexes } } })
  const byIndex = new Map(species.map((x) => [x.aiClassIndex, x]))
  return parsed.data.candidates.map((item, index) => {
    const sp = byIndex.get(item.classIndex)
    return sp ? { rank: index + 1, speciesId: sp.id, comName: sp.comName, sciName: sp.sciName, confidence: item.confidence } : null
  }).filter(Boolean)
}

export async function processOne() {
  const task = await claim()
  if (!task) return false
  try {
    const candidates = await infer(task)
    if (!candidates.length) throw Object.assign(new Error('no supported species'), { code: 'NO_SUPPORTED_SPECIES' })
    await prisma.recognitionTask.updateMany({
      where: { id: task.id, status: 'processing' },
      data: { status: 'succeeded', candidates, modelVersion: config.ai.modelVersion, completedAt: new Date() }
    })
  } catch (error) {
    const code = FAILURE.has(error.code) ? error.code : 'INTERNAL_ERROR'
    if (task.retryCount < 1 && !['INVALID_IMAGE', 'NO_BIRD', 'NO_SUPPORTED_SPECIES'].includes(code)) {
      await prisma.recognitionTask.updateMany({
        where: { id: task.id, status: 'processing' },
        data: { status: 'pending', retryCount: { increment: 1 }, failureCode: code }
      })
    } else {
      await prisma.recognitionTask.updateMany({
        where: { id: task.id, status: 'processing' },
        data: { status: 'failed', failureCode: code, completedAt: new Date() }
      })
    }
  }
  return true
}

async function main() {
  console.log('recognition worker started')
  while (true) {
    const worked = config.ai.enabled ? await processOne() : false
    if (!worked) await new Promise((resolve) => setTimeout(resolve, 1000))
  }
}

function safeErrorMeta(error) {
  return {
    name: typeof error?.name === 'string' ? error.name : 'Error',
    code: typeof error?.code === 'string' || typeof error?.code === 'number'
      ? error.code
      : null
  }
}

export async function runWorkerCli({
  validateConfig = assertProductionConfig,
  execute = main
} = {}) {
  try {
    validateConfig()
    await execute()
  } catch (error) {
    console.error('[RECOGNITION_WORKER_FAILED]', safeErrorMeta(error))
    process.exitCode = 1
  }
}

if (process.argv[1]?.endsWith('recognition.worker.js')) {
  void runWorkerCli()
}
