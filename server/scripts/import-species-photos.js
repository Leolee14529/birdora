#!/usr/bin/env node
import { createHash } from 'node:crypto'
import { realpath, readFile, stat } from 'node:fs/promises'
import { extname, isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { assertApplyEnvironment, LICENSE_URLS, PLACEHOLDER } from './species-photo-import-policy.js'
const SERVER_ROOT = fileURLToPath(new URL('../', import.meta.url))
const DEFAULT_MANIFEST = resolve(SERVER_ROOT, 'prisma/species-photos/manifest.json')
const MAX_INPUT_BYTES = 15 * 1024 * 1024
const MAX_OUTPUT_BYTES = 5 * 1024 * 1024
const MAX_INPUT_PIXELS = 40_000_000
const MAX_ENTRIES = 1000
const OUTPUT_EDGE = 1600
const ENTRY_KEYS = new Set([
  'speciesCode', 'file', 'sourceUrl', 'author', 'licenseCode', 'licenseUrl'
])
const INPUT_FORMATS = new Map([
  ['jpeg', new Set(['.jpg', '.jpeg'])],
  ['png', new Set(['.png'])],
  ['webp', new Set(['.webp'])]
])
function usage() {
  console.log(`Usage:
  node scripts/import-species-photos.js [--manifest <path>] [--dry-run]
  node scripts/import-species-photos.js --manifest <path> --apply

Default manifest: ${DEFAULT_MANIFEST}
The default mode is dry-run. --apply writes MinIO objects and SpeciesPhoto rows.`)
}
function parseArgs(argv) {
  if (argv.includes('--apply') && argv.includes('--dry-run')) {
    throw new Error('--apply and --dry-run cannot be used together')
  }
  const options = { apply: false, manifestPath: DEFAULT_MANIFEST }
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--apply') options.apply = true
    else if (argument === '--dry-run') options.apply = false
    else if (argument === '--help' || argument === '-h') options.help = true
    else if (argument === '--manifest') {
      const value = argv[index + 1]
      if (!value || value.startsWith('--')) throw new Error('--manifest requires a path')
      options.manifestPath = resolve(process.cwd(), value)
      index += 1
    } else {
      throw new Error(`Unknown argument: ${argument}`)
    }
  }
  return options
}
function rejectUnknownKeys(value, allowed, label) {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new Error(`${label} contains an unknown field: ${key}`)
  }
}
function requiredText(value, label, maxLength = 2048) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} is required`)
  const clean = value.trim()
  if (clean.length > maxLength) throw new Error(`${label} is too long`)
  if (PLACEHOLDER.test(clean)) throw new Error(`${label} still contains a placeholder`)
  return clean
}

function httpsUrl(value, label) {
  const clean = requiredText(value, label)
  let parsed
  try {
    parsed = new URL(clean)
  } catch {
    throw new Error(`${label} must be a valid URL`)
  }
  if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) {
    throw new Error(`${label} must be an HTTPS URL without embedded credentials`)
  }
  return parsed.toString()
}

function validateEntry(raw, index) {
  const label = `photos[${index}]`
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`${label} must be an object`)
  }
  rejectUnknownKeys(raw, ENTRY_KEYS, label)
  const speciesCode = requiredText(raw.speciesCode, `${label}.speciesCode`, 24)
  if (!/^[a-z0-9]{2,24}$/.test(speciesCode)) {
    throw new Error(`${label}.speciesCode must be a lowercase eBird-style code`)
  }
  const licenseCode = requiredText(raw.licenseCode, `${label}.licenseCode`, 32)
  if (!LICENSE_URLS.has(licenseCode)) {
    throw new Error(`${label}.licenseCode is not in the approved CC/public-domain list`)
  }
  const licenseUrl = httpsUrl(raw.licenseUrl, `${label}.licenseUrl`)
  if (licenseUrl !== LICENSE_URLS.get(licenseCode)) {
    throw new Error(`${label}.licenseUrl does not match the canonical URL for ${licenseCode}`)
  }
  return {
    speciesCode,
    file: requiredText(raw.file, `${label}.file`, 240),
    sourceUrl: httpsUrl(raw.sourceUrl, `${label}.sourceUrl`),
    author: requiredText(raw.author, `${label}.author`, 240),
    licenseCode,
    licenseUrl
  }
}

async function loadManifest(manifestPath) {
  const manifestRealPath = await realpath(manifestPath).catch(() => null)
  if (!manifestRealPath) throw new Error(`Manifest not found: ${manifestPath}`)
  let raw
  try {
    raw = JSON.parse(await readFile(manifestRealPath, 'utf8'))
  } catch (error) {
    throw new Error(`Manifest is not valid JSON: ${error.message}`)
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Manifest root must be an object')
  }
  rejectUnknownKeys(raw, new Set(['version', 'photos']), 'manifest')
  if (raw.version !== 1) throw new Error('Manifest version must be 1')
  if (!Array.isArray(raw.photos) || !raw.photos.length || raw.photos.length > MAX_ENTRIES) {
    throw new Error(`Manifest photos must contain 1-${MAX_ENTRIES} entries`)
  }
  const entries = raw.photos.map(validateEntry)
  const duplicates = entries.filter((item, index) =>
    entries.findIndex((candidate) => candidate.speciesCode === item.speciesCode) !== index
  )
  if (duplicates.length) throw new Error(`Duplicate speciesCode: ${duplicates[0].speciesCode}`)
  return { manifestPath: manifestRealPath, entries }
}

function isOutside(basePath, candidatePath) {
  const relation = relative(basePath, candidatePath)
  return relation === '..' || relation.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) || isAbsolute(relation)
}

async function inspectInput(entry, manifestDirectory) {
  if (isAbsolute(entry.file)) throw new Error(`${entry.speciesCode}: file must be relative`)
  const baseRealPath = await realpath(manifestDirectory)
  const lexicalPath = resolve(baseRealPath, entry.file)
  if (isOutside(baseRealPath, lexicalPath)) {
    throw new Error(`${entry.speciesCode}: file escapes the manifest directory`)
  }
  const filePath = await realpath(lexicalPath).catch(() => null)
  if (!filePath || isOutside(baseRealPath, filePath)) {
    throw new Error(`${entry.speciesCode}: file is missing or resolves outside the manifest directory`)
  }
  const fileStat = await stat(filePath)
  if (!fileStat.isFile() || fileStat.size <= 0 || fileStat.size > MAX_INPUT_BYTES) {
    throw new Error(`${entry.speciesCode}: file must be 1-${MAX_INPUT_BYTES} bytes`)
  }
  const extension = extname(filePath).toLowerCase()
  const metadata = await sharp(filePath, { failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS }).metadata()
  const extensions = INPUT_FORMATS.get(metadata.format)
  if (!extensions?.has(extension)) {
    throw new Error(`${entry.speciesCode}: extension and decoded JPEG/PNG/WebP format do not match`)
  }
  if (!metadata.width || !metadata.height || Number(metadata.pages || 1) !== 1) {
    throw new Error(`${entry.speciesCode}: image dimensions are invalid or the image is animated`)
  }
  return { ...entry, filePath, inputSize: fileStat.size }
}

async function normalize(entry) {
  const { data, info } = await sharp(entry.filePath, {
    failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS, sequentialRead: true
  })
    .rotate()
    .resize({ width: OUTPUT_EDGE, height: OUTPUT_EDGE, fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb')
    .webp({ quality: 82, alphaQuality: 90, effort: 4, smartSubsample: true })
    .toBuffer({ resolveWithObject: true })
  if (info.format !== 'webp' || !data.length || data.length > MAX_OUTPUT_BYTES || !info.width || !info.height) {
    throw new Error(`${entry.speciesCode}: normalized WebP is invalid or exceeds ${MAX_OUTPUT_BYTES} bytes`)
  }
  const contentHash = createHash('sha256').update(data).digest('hex')
  const objectKey = `species/${entry.speciesCode}/${contentHash}.webp`
  return { data, size: data.length, width: info.width, height: info.height, contentHash, objectKey }
}

function summarize({ data, ...summary }) {
  return summary
}

function sameSummary(actual, expected) {
  return ['size', 'width', 'height', 'contentHash', 'objectKey'].every((key) => actual[key] === expected[key])
}

async function openApplyResources(entries) {
  const [{ PrismaClient }, storage] = await Promise.all([
    import('@prisma/client'), import('../src/db/minio.js')
  ])
  const prisma = new PrismaClient()
  try {
    if (typeof prisma.speciesPhoto?.upsert !== 'function') {
      throw new Error('SpeciesPhoto Prisma delegate is unavailable; run migrate deploy and prisma generate first')
    }
    const species = await prisma.birdSpecies.findMany({
      where: { speciesCode: { in: entries.map((item) => item.speciesCode) } },
      select: { id: true, speciesCode: true }
    })
    const byCode = new Map(species.map((item) => [item.speciesCode, item]))
    const missing = entries.filter((item) => !byCode.has(item.speciesCode)).map((item) => item.speciesCode)
    if (missing.length) throw new Error(`Species codes not found in database: ${missing.join(', ')}`)
    const bucketExists = await storage.minioClient.bucketExists(storage.BUCKET)
    if (!bucketExists) {
      throw new Error('Configured MinIO bucket does not exist; verify the production target before importing')
    }
    return { prisma, storage, byCode }
  } catch (error) {
    await prisma.$disconnect()
    throw error
  }
}

async function applyPhoto(entry, normalized, resources) {
  const { prisma, storage, byCode } = resources
  const speciesId = byCode.get(entry.speciesCode).id
  const previous = await prisma.speciesPhoto.findUnique({ where: { speciesId }, select: { objectKey: true } })
  await storage.minioClient.putObject(
    storage.BUCKET,
    normalized.objectKey,
    normalized.data,
    normalized.size,
    {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Amz-Meta-Content-Hash': normalized.contentHash
    }
  )
  console.log(`  uploaded: ${normalized.objectKey}`)
  const photo = {
    objectKey: normalized.objectKey,
    mimeType: 'image/webp',
    size: normalized.size,
    width: normalized.width,
    height: normalized.height,
    contentHash: normalized.contentHash,
    sourceUrl: entry.sourceUrl,
    author: entry.author,
    licenseCode: entry.licenseCode,
    licenseUrl: entry.licenseUrl
  }
  await prisma.speciesPhoto.upsert({
    where: { speciesId },
    create: { speciesId, ...photo },
    update: photo
  })
  console.log(`  applied: ${entry.speciesCode} -> ${normalized.objectKey}`)
  if (previous?.objectKey && previous.objectKey !== normalized.objectKey) {
    console.log(`  retained old object: ${previous.objectKey}`)
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) return usage()
  if (options.apply) await assertApplyEnvironment(SERVER_ROOT)
  const manifest = await loadManifest(options.manifestPath)
  const manifestDirectory = resolve(manifest.manifestPath, '..')
  const inspected = []
  for (const entry of manifest.entries) inspected.push(await inspectInput(entry, manifestDirectory))
  const mode = options.apply ? 'APPLY' : 'DRY-RUN'
  console.log(`[${mode}] ${manifest.manifestPath} (${inspected.length} photos)`)
  const prepared = []
  let totalInput = 0
  let totalOutput = 0
  for (const entry of inspected) {
    const summary = summarize(await normalize(entry))
    prepared.push({ entry, summary })
    totalInput += entry.inputSize
    totalOutput += summary.size
    console.log(`${entry.speciesCode}: ${summary.width}x${summary.height}, ${summary.size} bytes`)
    console.log(`  ${summary.objectKey}`)
  }
  const resources = options.apply ? await openApplyResources(inspected) : null
  try {
    for (const { entry, summary } of prepared) {
      if (!resources) continue
      const normalized = await normalize(entry)
      if (!sameSummary(normalized, summary)) {
        throw new Error(`${entry.speciesCode}: file changed after batch preflight; no further writes performed`)
      }
      await applyPhoto(entry, normalized, resources)
    }
  } finally {
    if (resources) await resources.prisma.$disconnect()
  }
  console.log(`[${mode}] complete: ${totalInput} input bytes -> ${totalOutput} WebP bytes`)
  if (!options.apply) console.log('No database or MinIO writes were performed. Add --apply only on the target server.')
}

main().catch((error) => {
  console.error(`[ERROR] ${error.message}`)
  process.exitCode = 1
})
