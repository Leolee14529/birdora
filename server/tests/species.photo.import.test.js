import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'

const SERVER_ROOT = resolve(import.meta.dirname, '..')
const IMPORTER = resolve(SERVER_ROOT, 'scripts/import-species-photos.js')

function runImporter(args) {
  return spawnSync(process.execPath, [IMPORTER, ...args], {
    cwd: SERVER_ROOT,
    encoding: 'utf8',
    env: { ...process.env, DATABASE_URL: '', MINIO_ENDPOINT: '' }
  })
}

describe('species photo importer', () => {
  it('documents dry-run as the default mode', () => {
    const result = runImporter(['--help'])

    expect(result.status).toBe(0)
    expect(result.stdout).toContain('The default mode is dry-run')
    expect(result.stdout).toContain('--apply')
  })

  it('rejects conflicting write-mode flags before reading a manifest', () => {
    const result = runImporter(['--apply', '--dry-run'])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('--apply and --dry-run cannot be used together')
  })

  it('fails closed before apply when production storage variables are absent', () => {
    const result = runImporter(['--apply'])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('Production species photo import configuration is invalid')
    expect(result.stderr).toContain('NODE_ENV=production')
  })

  it('normalizes a valid image without opening database or MinIO resources', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'birdora-species-photo-'))
    try {
      const imagesDirectory = join(directory, 'images')
      const imagePath = join(imagesDirectory, 'litegr.png')
      const manifestPath = join(directory, 'manifest.json')
      await mkdir(imagesDirectory)
      await sharp({
        create: { width: 24, height: 16, channels: 3, background: '#315f4e' }
      }).png().toFile(imagePath)
      await writeFile(manifestPath, JSON.stringify({
        version: 1,
        photos: [{
          speciesCode: 'litegr',
          file: 'images/litegr.png',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bird_test_photo.jpg',
          author: 'Test Photographer',
          licenseCode: 'CC-BY-4.0',
          licenseUrl: 'https://creativecommons.org/licenses/by/4.0/'
        }]
      }))

      const result = runImporter(['--manifest', manifestPath])

      expect(result.status, result.stderr).toBe(0)
      expect(result.stdout).toContain('[DRY-RUN]')
      expect(result.stdout).toMatch(/species\/litegr\/[a-f0-9]{64}\.webp/)
      expect(result.stdout).toContain('No database or MinIO writes were performed')
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })
})
