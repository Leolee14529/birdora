import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from '../src/utils/password.js'
import { signToken, verifyToken } from '../src/utils/jwt.js'

describe('password', () => {
  it('hash 后能 verify 通过', async () => {
    const h = await hashPassword('123456')
    expect(h).not.toBe('123456')
    expect(await verifyPassword('123456', h)).toBe(true)
  })

  it('错误密码 verify 失败', async () => {
    const h = await hashPassword('123456')
    expect(await verifyPassword('wrong', h)).toBe(false)
  })
})

describe('jwt', () => {
  it('sign 后 verify 得到 payload', () => {
    const token = signToken({ userId: 42 })
    const decoded = verifyToken(token)
    expect(decoded.userId).toBe(42)
  })
})
