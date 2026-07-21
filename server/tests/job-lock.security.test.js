import { describe, expect, it, vi } from 'vitest'
import { withCleanupJobLock } from '../src/db/jobLock.js'

function fakeClient({ acquired = true } = {}) {
  return {
    connect: vi.fn(),
    query: vi.fn()
      .mockResolvedValueOnce({ rows: [{ acquired }] })
      .mockResolvedValue({ rows: [{ pg_advisory_unlock: true }] }),
    end: vi.fn()
  }
}

describe('cleanup PostgreSQL session advisory lock', () => {
  it('锁被占用时不执行任务并关闭专用连接', async () => {
    const client = fakeClient({ acquired: false })
    const work = vi.fn()

    await expect(withCleanupJobLock(work, { createClient: () => client }))
      .resolves.toEqual({ acquired: false, value: null })

    expect(work).not.toHaveBeenCalled()
    expect(client.end).toHaveBeenCalledOnce()
  })

  it('任务真正 settle 前不 unlock，完成后才释放并断开', async () => {
    const client = fakeClient()
    let resolveWork
    const work = vi.fn(() => new Promise((resolve) => { resolveWork = resolve }))

    const running = withCleanupJobLock(work, { createClient: () => client })
    await vi.waitFor(() => expect(work).toHaveBeenCalledOnce())
    expect(client.query).toHaveBeenCalledTimes(1)
    expect(client.end).not.toHaveBeenCalled()

    resolveWork('done')
    await expect(running).resolves.toEqual({ acquired: true, value: 'done' })
    expect(client.query).toHaveBeenCalledTimes(2)
    expect(client.end).toHaveBeenCalledOnce()
  })

  it('任务抛错仍释放 session lock', async () => {
    const client = fakeClient()

    await expect(withCleanupJobLock(
      () => Promise.reject(new Error('cleanup failed')),
      { createClient: () => client }
    )).rejects.toThrow('cleanup failed')

    expect(client.query).toHaveBeenCalledTimes(2)
    expect(client.end).toHaveBeenCalledOnce()
  })
})

