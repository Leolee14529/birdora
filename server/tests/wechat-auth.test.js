import { describe, expect, it, vi } from 'vitest'
import express from 'express'
import request from 'supertest'
import {
  createWechatCode2SessionClient,
  WechatCode2SessionError
} from '../src/integrations/wechat/code2Session.client.js'
import { createLocalWechatExchange, createWxLoginService } from '../src/modules/auth/auth.service.js'
import { createAuthController } from '../src/modules/auth/auth.controller.js'
import { createAuthRouter } from '../src/modules/auth/auth.routes.js'
import { errorHandler } from '../src/middlewares/error.js'

const VALID_CODE = 'test-login-code-123456'
const OPENID = 'openid_1234567890abcdef'
const UNIONID = 'unionid_1234567890abcdef'

describe('WeChat code2Session client', () => {
  it('uses encoded query parameters and returns validated identifiers', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ openid: OPENID, unionid: UNIONID, session_key: 'never-store-me' })
    }))
    const client = createWechatCode2SessionClient({
      appid: 'wx-test-appid',
      appsecret: 'test-app-secret',
      fetchImpl,
      timeoutMs: 100
    })

    await expect(client.exchange(VALID_CODE)).resolves.toEqual({ openid: OPENID, unionid: UNIONID })

    const [url, options] = fetchImpl.mock.calls[0]
    expect(url).toBeInstanceOf(URL)
    expect(url.searchParams.get('appid')).toBe('wx-test-appid')
    expect(url.searchParams.get('js_code')).toBe(VALID_CODE)
    expect(url.searchParams.get('grant_type')).toBe('authorization_code')
    expect(options.signal).toBeInstanceOf(AbortSignal)
  })

  it('classifies an expired one-time code without exposing upstream errmsg', async () => {
    const client = createWechatCode2SessionClient({
      appid: 'wx-test-appid',
      appsecret: 'test-app-secret',
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ errcode: 40163, errmsg: 'sensitive upstream detail' })
      })
    })

    await expect(client.exchange(VALID_CODE)).rejects.toMatchObject({
      name: 'WechatCode2SessionError',
      kind: 'invalid_code',
      message: 'WeChat code2Session request failed'
    })
  })

  it('rejects a successful-looking response without a valid openid', async () => {
    const client = createWechatCode2SessionClient({
      appid: 'wx-test-appid',
      appsecret: 'test-app-secret',
      fetchImpl: async () => ({ ok: true, json: async () => ({ openid: '../bad' }) })
    })

    await expect(client.exchange(VALID_CODE)).rejects.toMatchObject({ kind: 'invalid_response' })
  })

  it('aborts a stalled upstream request at the configured timeout', async () => {
    const fetchImpl = vi.fn((url, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => {
        const error = new Error('aborted')
        error.name = 'AbortError'
        reject(error)
      }, { once: true })
    }))
    const client = createWechatCode2SessionClient({
      appid: 'wx-test-appid',
      appsecret: 'test-app-secret',
      fetchImpl,
      timeoutMs: 5
    })

    await expect(client.exchange(VALID_CODE)).rejects.toMatchObject({ kind: 'timeout' })
  })
})

describe('WeChat login service', () => {
	it('uses one stable non-WeChat identity for explicit local development', async () => {
		const exchange = createLocalWechatExchange()
		await expect(exchange(VALID_CODE)).resolves.toEqual({
			openid: 'local_birdora_development',
			unionid: null
		})
	})

  it('validates code before calling the gateway', async () => {
    const exchangeCode = vi.fn()
    const wxLogin = createWxLoginService({ exchangeCode })

    await expect(wxLogin({})).rejects.toMatchObject({ status: 400, message: '缺少 code' })
    await expect(wxLogin({ code: 'bad code' })).rejects.toMatchObject({
      status: 400,
      message: '微信登录凭证格式不正确'
    })
    expect(exchangeCode).not.toHaveBeenCalled()
  })

  it('upserts by openid and preserves the {token, user} response contract', async () => {
    const avatarPublicId = '5c85f65c-f59f-43e5-aee9-384b04478f42'
    const user = {
      id: 7,
      wxOpenid: OPENID,
      wxUnionid: UNIONID,
      passwordHash: 'do-not-return',
      publicIdKey: 'do-not-return',
      avatarMediaId: 21,
      avatarUrl: 'https://legacy.invalid/avatar.svg',
      avatarMedia: {
        id: 21,
        userId: 7,
        publicId: avatarPublicId,
        objectKey: '7/avatar-draft/safe.jpg',
        type: 'image',
        purpose: 'avatar',
        mimeType: 'image/jpeg',
        size: 128,
        expiresAt: null
      },
      nickname: '微信用户'
    }
    const prismaClient = { user: { upsert: vi.fn(async () => user) } }
    const exchangeCode = vi.fn(async () => ({ openid: OPENID, unionid: UNIONID }))
    const tokenSigner = vi.fn(() => 'signed-token')
    const wxLogin = createWxLoginService({
      prismaClient,
      exchangeCode,
      tokenSigner,
      publicIdentityFactory: () => ({ publicId: 'birdora-test', publicIdKey: 'birdora-test' })
    })

    const result = await wxLogin({ code: VALID_CODE })

    expect(prismaClient.user.upsert).toHaveBeenCalledWith({
      where: { wxOpenid: OPENID },
      update: { wxUnionid: UNIONID },
      create: {
        wxOpenid: OPENID,
        wxUnionid: UNIONID,
        nickname: '微信用户',
        publicId: 'birdora-test',
        publicIdKey: 'birdora-test'
      },
      include: { avatarMedia: true }
    })
    expect(result).toMatchObject({ token: 'signed-token', user: { id: 7, nickname: '微信用户' } })
    expect(result.user.avatarUrl).toBe(`/api/media/content/${avatarPublicId}`)
    expect(result.user.avatarMedia).toBeUndefined()
    expect(result.user.passwordHash).toBeUndefined()
    expect(result.user.publicIdKey).toBeUndefined()
    expect(result.user.wxOpenid).toBeUndefined()
    expect(result.user.wxUnionid).toBeUndefined()
  })

  it('maps gateway failures to stable non-secret API errors', async () => {
    const expiredLogin = createWxLoginService({
      exchangeCode: async () => { throw new WechatCode2SessionError('invalid_code') }
    })
    const unavailableLogin = createWxLoginService({
      exchangeCode: async () => { throw new WechatCode2SessionError('invalid_response') }
    })

    await expect(expiredLogin({ code: VALID_CODE })).rejects.toMatchObject({
      status: 401,
      message: '微信登录凭证已失效，请重试'
    })
    await expect(unavailableLogin({ code: VALID_CODE })).rejects.toMatchObject({
      status: 502,
      message: '微信登录服务暂不可用，请稍后重试'
    })
  })

  it('rejects an invalid openid even when an injected gateway returns it', async () => {
    const wxLogin = createWxLoginService({
      exchangeCode: async () => ({ openid: '../bad', unionid: null })
    })

    await expect(wxLogin({ code: VALID_CODE })).rejects.toMatchObject({ status: 502 })
  })
})

describe('POST /api/auth/wx-login integration', () => {
  it('keeps the public response envelope and {token, user} data contract', async () => {
    const service = {
      wxLogin: vi.fn(async () => ({ token: 'route-token', user: { id: 9, nickname: '微信用户' } }))
    }
    const app = express()
    app.use(express.json())
    app.use('/api/auth', createAuthRouter({
      authController: createAuthController(service),
      wxLoginRateLimit: (req, res, next) => next()
    }))
    app.use(errorHandler)

    const response = await request(app)
      .post('/api/auth/wx-login')
      .send({ code: VALID_CODE })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      code: 0,
      message: 'ok',
      data: { token: 'route-token', user: { id: 9, nickname: '微信用户' } }
    })
    expect(service.wxLogin).toHaveBeenCalledWith({ code: VALID_CODE })
  })

  it('账密注册和登录都经过同一 IP 限流边界', async () => {
    const service = {
      register: vi.fn(),
      login: vi.fn(),
      wxLogin: vi.fn(),
      getMe: vi.fn()
    }
    const credentialRateLimit = vi.fn((req, res) => {
      res.status(429).json({ code: 429, message: 'limited' })
    })
    const app = express()
    app.use(express.json())
    app.use('/api/auth', createAuthRouter({
      authController: createAuthController(service),
      registerRateLimit: credentialRateLimit,
      loginRateLimit: credentialRateLimit,
      wxLoginRateLimit: (req, res, next) => next()
    }))
    app.use(errorHandler)

    const [register, login] = await Promise.all([
      request(app).post('/api/auth/register').send({}),
      request(app).post('/api/auth/login').send({})
    ])

    expect(register.status).toBe(429)
    expect(login.status).toBe(429)
    expect(credentialRateLimit).toHaveBeenCalledTimes(2)
    expect(service.register).not.toHaveBeenCalled()
    expect(service.login).not.toHaveBeenCalled()
  })
})
