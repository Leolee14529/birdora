import { resolve } from 'node:path'

export const PLACEHOLDER = /(?:replace[_ -]?with|change[_ -]?me|example\.(?:com|org|net))/i

export const LICENSE_URLS = new Map([
  ['CC0-1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  ['PDM-1.0', 'https://creativecommons.org/publicdomain/mark/1.0/'],
  ...['2.0', '2.5', '3.0', '4.0'].flatMap((version) => [
    [`CC-BY-${version}`, `https://creativecommons.org/licenses/by/${version}/`],
    [`CC-BY-SA-${version}`, `https://creativecommons.org/licenses/by-sa/${version}/`]
  ])
])

const REQUIRED_APPLY_ENV = [
  'DATABASE_URL',
  'MINIO_ENDPOINT',
  'MINIO_PORT',
  'MINIO_USE_SSL',
  'MINIO_ACCESS_KEY',
  'MINIO_SECRET_KEY',
  'MINIO_BUCKET'
]
const INSECURE_VALUES = new Set([
  'change-me',
  'change-me-access-key',
  'change-me-secret-key',
  'minioadmin',
  'your-database-url-here'
])

export async function assertApplyEnvironment(serverRoot) {
  const { default: dotenv } = await import('dotenv')
  dotenv.config({ path: resolve(serverRoot, '.env'), quiet: true })

  const invalid = REQUIRED_APPLY_ENV.filter((key) => {
    const value = process.env[key]?.trim()
    return !value || INSECURE_VALUES.has(value.toLowerCase())
  })
  const port = Number(process.env.MINIO_PORT)
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) invalid.push('MINIO_PORT')
  if (!['true', 'false'].includes(process.env.MINIO_USE_SSL)) invalid.push('MINIO_USE_SSL')
  if (/^https?:\/\//i.test(process.env.MINIO_ENDPOINT || '')) invalid.push('MINIO_ENDPOINT')
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(process.env.MINIO_BUCKET || '')) {
    invalid.push('MINIO_BUCKET')
  }
  if (process.env.NODE_ENV !== 'production') invalid.unshift('NODE_ENV=production')

  if (invalid.length) {
    throw new Error(`Production species photo import configuration is invalid: ${[...new Set(invalid)].join(', ')}`)
  }
}
