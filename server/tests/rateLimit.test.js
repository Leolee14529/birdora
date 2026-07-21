import { describe, expect, it, vi } from 'vitest'
import { EventEmitter } from 'node:events'
import { createRateLimit } from '../src/middlewares/rateLimit.js'
import { createConcurrencyLimit } from '../src/middlewares/concurrencyLimit.js'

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

describe('in-flight concurrency limiter', () => {
  function streamingResponse() {
    const events = new EventEmitter()
    return Object.assign(events, responseDouble())
  }

  it('在途达到每用户或全局上限时拒绝，并在 finish/close 后幂等释放', () => {
    const limit = createConcurrencyLimit({
      globalMax: 2,
      perKeyMax: 1,
      keyGenerator: (req) => req.key
    })
    const first = streamingResponse()
    const second = streamingResponse()
    limit({ key: 'a' }, first, vi.fn())
    limit({ key: 'b' }, second, vi.fn())
    const startedRequest = { key: 'a' }
    // 重新取已注入回调需要使用原请求对象；先释放并重新占用 a。
    first.emit('finish')
    const workingResponse = streamingResponse()
    limit(startedRequest, workingResponse, vi.fn())
    startedRequest.markConcurrencyWorkStarted()
    workingResponse.emit('close')

    const sameUser = streamingResponse()
    const sameUserNext = vi.fn()
    limit({ key: 'a' }, sameUser, sameUserNext)
    expect(sameUser.statusCode).toBe(429)
    expect(sameUserNext).not.toHaveBeenCalled()

    const globallyBlocked = streamingResponse()
    limit({ key: 'c' }, globallyBlocked, vi.fn())
    expect(globallyBlocked.statusCode).toBe(503)

    startedRequest.releaseConcurrencySlot()
    workingResponse.emit('finish')
    const afterRelease = streamingResponse()
    const afterReleaseNext = vi.fn()
    limit({ key: 'c' }, afterRelease, afterReleaseNext)
    expect(afterReleaseNext).toHaveBeenCalledOnce()
    second.emit('close')
    afterRelease.emit('finish')
  })
})
