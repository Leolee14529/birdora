import { Client } from 'minio'
import config from '../config/index.js'

export const minioClient = new Client({
  endPoint: config.minio.endPoint,
  port: config.minio.port,
  useSSL: config.minio.useSSL,
  region: config.minio.region,
  accessKey: config.minio.accessKey,
  secretKey: config.minio.secretKey
})

// 只用于生成给小程序使用的预签名 URL。对象操作仍走上面的内网客户端，
// 避免服务端上传绕公网；签名中的 Host 则使用正式 HTTPS 域名。
export const publicMinioClient = new Client({
  endPoint: config.minio.publicEndPoint,
  port: config.minio.publicPort,
  useSSL: config.minio.publicUseSSL,
  region: config.minio.region,
  accessKey: config.minio.accessKey,
  secretKey: config.minio.secretKey
})

export const BUCKET = config.minio.bucket

// 确保 bucket 存在（首次上传前调用）
export async function ensureBucket() {
  const exists = await minioClient.bucketExists(BUCKET).catch(() => false)
  if (!exists) {
    await minioClient.makeBucket(BUCKET)
  }
}
