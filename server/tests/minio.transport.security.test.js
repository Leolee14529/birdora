import { EventEmitter } from 'node:events'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHardTimeoutTransport } from '../src/db/minio.js'

function fakeClientRequest() {
  const request = new EventEmitter()
  request.destroy = vi.fn((error) => request.emit('error', error))
  return request
}

function fakeIncomingMessage() {
  const response = new EventEmitter()
  response.destroy = vi.fn((error) => response.emit('error', error))
  return response
}

describe('MinIO 网络请求硬截止时间', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('超时会 destroy 真正交给 SDK 的 ClientRequest', async () => {
    vi.useFakeTimers()
    const request = fakeClientRequest()
    const baseTransport = { request: vi.fn(() => request) }
    const transport = createHardTimeoutTransport(baseTransport, 1_000)

    expect(transport.request({ method: 'PUT' }, vi.fn())).toBe(request)
    await vi.advanceTimersByTimeAsync(1_001)

    expect(request.destroy).toHaveBeenCalledTimes(1)
    expect(request.destroy.mock.calls[0][0]).toMatchObject({ code: 'ETIMEDOUT' })
  })

  it.each(['error', 'close'])('响应头前 ClientRequest %s 会清除硬超时计时器', async (event) => {
    vi.useFakeTimers()
    const request = fakeClientRequest()
    const transport = createHardTimeoutTransport({ request: () => request }, 1_000)

    transport.request({ method: 'PUT' }, vi.fn())
    request.emit(event, event === 'error' ? new Error('network failed') : {})
    await vi.advanceTimersByTimeAsync(1_001)

    expect(request.destroy).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('仅收到响应头不会撤销截止时间，响应体停滞会销毁两端', async () => {
    vi.useFakeTimers()
    const request = fakeClientRequest()
    const response = fakeIncomingMessage()
    const transport = createHardTimeoutTransport({ request: () => request }, 1_000)

    transport.request({ method: 'GET' }, vi.fn())
    request.emit('response', response)
    request.emit('close')
    await vi.advanceTimersByTimeAsync(1_001)

    expect(response.destroy).toHaveBeenCalledTimes(1)
    expect(request.destroy).toHaveBeenCalledTimes(1)
    expect(response.destroy.mock.calls[0][0]).toMatchObject({ code: 'ETIMEDOUT' })
  })

  it.each(['end', 'error', 'close'])('IncomingMessage %s 会清除硬超时计时器', async (event) => {
    vi.useFakeTimers()
    const request = fakeClientRequest()
    const response = fakeIncomingMessage()
    const transport = createHardTimeoutTransport({ request: () => request }, 1_000)

    transport.request({ method: 'GET' }, vi.fn())
    request.emit('response', response)
    response.emit(event, event === 'error' ? new Error('body failed') : undefined)
    await vi.advanceTimersByTimeAsync(1_001)

    expect(response.destroy).not.toHaveBeenCalled()
    expect(request.destroy).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
})
