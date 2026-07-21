import { describe, expect, it, vi } from 'vitest'
import { createRateLimit } from '../src/middlewares/rateLimit.js'

function responseDouble() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) { this.headers[name] = value },
    status(value) { this.statusCode = value; return this },
    json(value) { this.body = value; return this }
  }
}

describe('rate limiter', () => {
  it('limits a client within the window and allows it after reset', () => {
    let time = 1000
    const limit = createRateLimit({
      windowMs: 1000,
      max: 2,
      now: () => time,
      keyGenerator: (req) => req.key
    })
    const req = { key: 'client-a' }

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const next = vi.fn()
      limit(req, responseDouble(), next)
      expect(next).toHaveBeenCalledOnce()
    }

    const blocked = responseDouble()
    const next = vi.fn()
    limit(req, blocked, next)
    expect(next).not.toHaveBeenCalled()
    expect(blocked.statusCode).toBe(429)
    expect(blocked.body).toEqual({ code: 429, message: '请求过于频繁，请稍后再试' })
    expect(blocked.headers['Retry-After']).toBe('1')

    time = 2000
    const reset = vi.fn()
    limit(req, responseDouble(), reset)
    expect(reset).toHaveBeenCalledOnce()
  })
})
