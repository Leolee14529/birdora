import prisma from '../../db/prisma.js'
import config from '../../config/index.js'
import { minioClient, BUCKET } from '../../db/minio.js'

const FAILURE = new Set(['INVALID_IMAGE', 'NO_BIRD', 'NO_SUPPORTED_SPECIES', 'MODEL_TIMEOUT', 'SERVICE_UNAVAILABLE'])

async function streamToBuffer(stream) {
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

async function claim() {
  return prisma.$transaction(async (tx) => {
    const task = await tx.recognitionTask.findFirst({ where: { status: 'pending' }, orderBy: { createdAt: 'asc' } })
    if (!task) return null
    const updated = await tx.recognitionTask.updateMany({
      where: { id: task.id, status: 'pending' },
      data: { status: 'processing', startedAt: new Date(), failureCode: null }
    })
    return updated.count ? task : null
  })
}

async function infer(task) {
  const media = await prisma.mediaAsset.findUnique({ where: { id: task.mediaId } })
  if (!media) throw Object.assign(new Error('missing media'), { code: 'INVALID_IMAGE' })
  const indexes = await prisma.birdSpecies.findMany({ where: { aiClassIndex: { not: null } }, select: { aiClassIndex: true } })
  const stream = await minioClient.getObject(BUCKET, media.objectKey)
  const image = await streamToBuffer(stream)
  const form = new FormData()
  form.append('file', new Blob([image], { type: media.mimeType || 'image/jpeg' }), 'bird.jpg')
  form.append('allowed_class_indexes', JSON.stringify(indexes.map((x) => x.aiClassIndex)))
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30000)
  let response
  try {
    response = await fetch(`${config.ai.serviceUrl}/infer`, { method: 'POST', body: form, signal: controller.signal })
  } catch (error) {
    throw Object.assign(error, { code: error.name === 'AbortError' ? 'MODEL_TIMEOUT' : 'SERVICE_UNAVAILABLE' })
  } finally {
    clearTimeout(timer)
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(body.message || 'inference failed'), { code: body.code || 'INTERNAL_ERROR' })
  const classIndexes = body.candidates.map((x) => x.classIndex)
  const species = await prisma.birdSpecies.findMany({ where: { aiClassIndex: { in: classIndexes } } })
  const byIndex = new Map(species.map((x) => [x.aiClassIndex, x]))
  return body.candidates.map((item, index) => {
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
    await prisma.recognitionTask.update({
      where: { id: task.id },
      data: { status: 'succeeded', candidates, modelVersion: config.ai.modelVersion, completedAt: new Date() }
    })
  } catch (error) {
    const code = FAILURE.has(error.code) ? error.code : 'INTERNAL_ERROR'
    if (task.retryCount < 1 && !['INVALID_IMAGE', 'NO_BIRD', 'NO_SUPPORTED_SPECIES'].includes(code)) {
      await prisma.recognitionTask.update({ where: { id: task.id }, data: { status: 'pending', retryCount: { increment: 1 }, failureCode: code } })
    } else {
      await prisma.recognitionTask.update({ where: { id: task.id }, data: { status: 'failed', failureCode: code, completedAt: new Date() } })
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

main().catch((error) => { console.error(error); process.exit(1) })
