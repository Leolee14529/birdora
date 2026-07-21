import { beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  user: { findUnique: vi.fn() }
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/modules/user/accountState.js', () => ({
  isAccountTombstone: (value) => String(value || '').startsWith('__birdora_account_deleted__:')
}))

import { authRequired } from '../src/middlewares/auth.js'
import { signToken } from '../src/utils/jwt.js'

function response() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis()
  }
}

describe('账号删除后 JWT 立即失效', () => {
  beforeEach(() => vi.clearAllMocks())

  it('活跃用户可通过鉴权', async () => {
    prisma.user.findUnique.mockResolvedValue({ publicIdKey: 'birdora-7' })
    const req = { headers: { authorization: `Bearer ${signToken({ userId: 7 })}` } }
    const res = response()
    const next = vi.fn()

    await authRequired(req, res, next)

    expect(req.userId).toBe(7)
    expect(next).toHaveBeenCalledWith()
    expect(res.status).not.toHaveBeenCalled()
  })

  it.each([
    [{ publicIdKey: '__birdora_account_deleted__:7:nonce' }],
    [null]
  ])('匿名 tombstone 或已物理删除用户的旧 JWT 返回 401 %#', async (user) => {
    prisma.user.findUnique.mockResolvedValue(user)
    const req = { headers: { authorization: `Bearer ${signToken({ userId: 7 })}` } }
    const res = response()
    const next = vi.fn()

    await authRequired(req, res, next)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(next).not.toHaveBeenCalled()
  })

  it('签名无效的 token 在查库前返回 401', async () => {
    const req = { headers: { authorization: 'Bearer invalid.token.value' } }
    const res = response()
    const next = vi.fn()

    await authRequired(req, res, next)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(prisma.user.findUnique).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })
})
