import { Client } from 'minio'
import * as http from 'node:http'
import * as https from 'node:https'
import config from '../config/index.js'

export const MINIO_REQUEST_TIMEOUT_MS = config.minio.requestTimeoutMs

// MinIO 的 SDK 没有为 putObject 暴露 AbortSignal。这里在最底层的
// ClientRequest 上设置硬截止时间；超时会 destroy 真正的网络请求，而不是
// 只对 Promise.race，让后台 PUT 继续写出一个失去数据库指针的对象。
export function createHardTimeoutTransport(baseTransport, timeoutMs) {
  return {
    request(...args) {
      const request = baseTransport.request(...args)
      let response = null
      const timer = setTimeout(() => {
        const error = new Error('Object storage request timed out')
        error.code = 'ETIMEDOUT'
        response?.destroy?.(error)
        request.destroy(error)
      }, timeoutMs)
      timer.unref?.()

      const clearDeadline = () => clearTimeout(timer)
      request.once('response', (incoming) => {
        response = incoming
        incoming.once('end', clearDeadline)
        incoming.once('error', clearDeadline)
        incoming.once('close', clearDeadline)
      })
      request.once('error', clearDeadline)
      request.once('close', () => {
        // 收到响应头后，ClientRequest 本身可能先 close；此时必须继续保护
        // IncomingMessage，直到响应体真正结束或关闭。
        if (!response) clearDeadline()
      })
      return request
    }
  }
}

const baseTransport = config.minio.useSSL ? https : http

export const minioClient = new Client({
  endPoint: config.minio.endPoint,
  port: config.minio.port,
  useSSL: config.minio.useSSL,
  region: config.minio.region,
  accessKey: config.minio.accessKey,
  secretKey: config.minio.secretKey,
  transport: createHardTimeoutTransport(baseTransport, MINIO_REQUEST_TIMEOUT_MS),
  // 单次请求的硬截止时间就是完整上界；禁止 SDK 在该上界之外另行重试。
  retryOptions: { disableRetry: true }
})

export const BUCKET = config.minio.bucket

// 确保 bucket 存在（首次上传前调用）
export async function ensureBucket() {
  const exists = await minioClient.bucketExists(BUCKET).catch(() => false)
  if (!exists) {
    await minioClient.makeBucket(BUCKET)
  }
}
