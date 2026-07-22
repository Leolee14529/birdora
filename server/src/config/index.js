import dotenv from 'dotenv'

dotenv.config()

const nodeEnv = process.env.NODE_ENV || 'development'
const host = process.env.HOST || '127.0.0.1'
const localWechatLoginRequested = process.env.LOCAL_WECHAT_LOGIN_ENABLED === 'true'
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1'])

const PLACEHOLDER_VALUES = new Set([
  '',
  'change-me',
  'change-me-access-key',
  'change-me-secret-key',
  'minioadmin',
  'your-secret-here',
  'your-database-url-here'
])

function positiveInteger(value, fallback) {
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback
}

function parseTrustProxy(value) {
  if (!value || value === 'false') return false
  if (value === 'true') return true
  if (/^\d+$/.test(value)) return Number(value)
  return value
}

export const config = {
  nodeEnv,
  appVersion: process.env.APP_VERSION || '1.1.1',
  port: positiveInteger(process.env.PORT, 3000),
  host,
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY || (nodeEnv === 'production' ? 'loopback' : '')),
  maintenanceMode: process.env.BIRDORA_MAINTENANCE_MODE === 'true',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  ai: {
    enabled: process.env.AI_RECOGNITION_ENABLED === 'true',
    serviceUrl: process.env.AI_SERVICE_URL || 'http://127.0.0.1:8100',
    modelVersion: process.env.AI_MODEL_VERSION || 'osea-20240824-v1',
    maxQueue: Number(process.env.AI_MAX_QUEUE) || 100
  },
  wx: {
    appid: process.env.WX_APPID || '',
    appsecret: process.env.WX_APPSECRET || '',
    code2SessionTimeoutMs: positiveInteger(process.env.WX_CODE_TIMEOUT_MS, 5000),
    localLoginRequested: localWechatLoginRequested,
    localLoginEnabled: localWechatLoginRequested && nodeEnv === 'development' && LOOPBACK_HOSTS.has(host)
  },
  authRateLimit: {
    windowMs: positiveInteger(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 60000),
    max: positiveInteger(process.env.AUTH_RATE_LIMIT_MAX, 30)
  },
  minio: {
    endPoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: Number(process.env.MINIO_PORT) || 9000,
    useSSL: process.env.MINIO_USE_SSL === 'true',
    region: process.env.MINIO_REGION || 'us-east-1',
    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
    bucket: process.env.MINIO_BUCKET || 'birdora',
    requestTimeoutMs: positiveInteger(process.env.MINIO_REQUEST_TIMEOUT_MS, 60_000),
    // 只能在生产副本/对象版本审计完成后由运维显式开启。false 时账号
    // tombstone fail closed，不删除对象指针也不声称 storage erasure。
    erasureVerified: process.env.MINIO_ERASURE_VERIFIED === 'true'
  }
}

function isPlaceholder(value) {
  return PLACEHOLDER_VALUES.has(typeof value === 'string' ? value.trim().toLowerCase() : '')
}

/**
 * Fail closed before a production listener is opened. Messages name missing
 * fields only; values (especially AppSecret/JWT secret) are never included.
 */
export function assertProductionConfig(candidate = config) {
  if (candidate.nodeEnv !== 'production') return

  const invalid = []
  const jwtSecret = typeof candidate.jwtSecret === 'string' ? candidate.jwtSecret : ''
  const wxAppid = typeof candidate.wx?.appid === 'string' ? candidate.wx.appid : ''
  const wxAppsecret = typeof candidate.wx?.appsecret === 'string' ? candidate.wx.appsecret : ''
  const minioAccessKey = typeof candidate.minio?.accessKey === 'string' ? candidate.minio.accessKey : ''
  const minioSecretKey = typeof candidate.minio?.secretKey === 'string' ? candidate.minio.secretKey : ''
  if (isPlaceholder(candidate.databaseUrl)) invalid.push('DATABASE_URL')
  if (isPlaceholder(jwtSecret) || jwtSecret.length < 32) invalid.push('JWT_SECRET')
  if (!/^wx[A-Za-z0-9_-]{8,62}$/.test(wxAppid)) invalid.push('WX_APPID')
  if (isPlaceholder(wxAppsecret) || wxAppsecret.length < 16) invalid.push('WX_APPSECRET')
  if (isPlaceholder(minioAccessKey) || minioAccessKey.length < 3) invalid.push('MINIO_ACCESS_KEY')
  if (isPlaceholder(minioSecretKey) || minioSecretKey.length < 16) invalid.push('MINIO_SECRET_KEY')

  if (invalid.length) {
    throw new Error(`Production configuration is invalid: ${invalid.join(', ')}`)
  }
}

export function assertLocalWechatLoginConfig(candidate = config) {
  if (!candidate.wx?.localLoginRequested) return
  if (candidate.nodeEnv !== 'development' || !LOOPBACK_HOSTS.has(candidate.host)) {
    throw new Error('Local WeChat login requires development mode and a loopback HOST')
  }
}

export default config
