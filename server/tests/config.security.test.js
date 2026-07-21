import { describe, expect, it } from 'vitest'
import { assertProductionConfig } from '../src/config/index.js'

function productionConfig(overrides = {}) {
  return {
    nodeEnv: 'production',
    databaseUrl: 'postgresql://example.invalid/birdora',
    jwtSecret: 'a-strong-test-secret-that-is-over-32-characters',
    wx: {
      appid: 'wx1234567890abcdef',
      appsecret: '1234567890abcdef1234567890abcdef'
    },
    ...overrides
  }
}

describe('production configuration guard', () => {
  it('accepts a structurally valid production configuration', () => {
    expect(() => assertProductionConfig(productionConfig())).not.toThrow()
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
