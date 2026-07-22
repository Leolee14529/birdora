import { describe, expect, it } from 'vitest'
import { assertLocalWechatLoginConfig, assertProductionConfig } from '../src/config/index.js'

function productionConfig(overrides = {}) {
  return {
    nodeEnv: 'production',
    databaseUrl: 'postgresql://example.invalid/birdora',
    jwtSecret: 'a-strong-test-secret-that-is-over-32-characters',
    wx: {
      appid: 'wx1234567890abcdef',
      appsecret: '1234567890abcdef1234567890abcdef'
    },
    minio: {
      accessKey: 'birdora-production',
      secretKey: 'a-strong-object-storage-secret'
    },
    ...overrides
  }
}

describe('production configuration guard', () => {
  it('accepts a structurally valid production configuration', () => {
    expect(() => assertProductionConfig(productionConfig())).not.toThrow()
  })

  it('拒绝公开默认或示例 MinIO 凭证且错误中不打印值', () => {
    const candidate = productionConfig({
      minio: { accessKey: 'minioadmin', secretKey: 'change-me-secret-key' }
    })

    expect(() => assertProductionConfig(candidate)).toThrow(
      'Production configuration is invalid: MINIO_ACCESS_KEY, MINIO_SECRET_KEY'
    )
  })

  it('rejects placeholder authentication secrets without printing values', () => {
    const candidate = productionConfig({
      jwtSecret: 'change-me',
      wx: { appid: '', appsecret: 'your-secret-here' }
    })

    expect(() => assertProductionConfig(candidate)).toThrow(
      'Production configuration is invalid: JWT_SECRET, WX_APPID, WX_APPSECRET'
    )
  })

  it('does not enforce production-only requirements in development', () => {
    expect(() => assertProductionConfig({ nodeEnv: 'development' })).not.toThrow()
  })
})

describe('local WeChat login guard', () => {
  const localConfig = {
    nodeEnv: 'development',
    host: '127.0.0.1',
    wx: { localLoginRequested: true, localLoginEnabled: true }
  }

  it('allows an explicit development-only loopback configuration', () => {
    expect(() => assertLocalWechatLoginConfig(localConfig)).not.toThrow()
  })

  it('rejects production or network-exposed local login', () => {
    expect(() => assertLocalWechatLoginConfig({ ...localConfig, nodeEnv: 'production' })).toThrow()
    expect(() => assertLocalWechatLoginConfig({ ...localConfig, host: '0.0.0.0' })).toThrow()
  })
})
