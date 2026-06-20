import dotenv from 'dotenv'

dotenv.config()

export const config = {
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '127.0.0.1',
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
    appsecret: process.env.WX_APPSECRET || ''
  },
  minio: {
    endPoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: Number(process.env.MINIO_PORT) || 9000,
    useSSL: process.env.MINIO_USE_SSL === 'true',
    publicEndPoint: process.env.MINIO_PUBLIC_ENDPOINT || process.env.MINIO_ENDPOINT || 'localhost',
    publicPort: Number(process.env.MINIO_PUBLIC_PORT) || Number(process.env.MINIO_PORT) || 9000,
    publicUseSSL: process.env.MINIO_PUBLIC_USE_SSL === 'true',
    region: process.env.MINIO_REGION || 'us-east-1',
    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
    bucket: process.env.MINIO_BUCKET || 'birdora'
  }
}

export default config
