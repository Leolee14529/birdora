import prisma from '../../db/prisma.js'
import { hashPassword, verifyPassword } from '../../utils/password.js'
import { signToken } from '../../utils/jwt.js'
import { AppError } from '../../utils/appError.js'
import config from '../../config/index.js'
import { randomUUID } from 'node:crypto'
import {
  createWechatCode2SessionClient,
  WechatCode2SessionError
} from '../../integrations/wechat/code2Session.client.js'
import { serializeOwnUser } from '../user/profileSerializer.js'

const VALID_LOGIN_CODE = /^[\x21-\x7E]{6,256}$/
const VALID_WX_IDENTIFIER = /^[A-Za-z0-9_-]{6,128}$/

const defaultWechatClient = createWechatCode2SessionClient({
  appid: config.wx.appid,
  appsecret: config.wx.appsecret,
  timeoutMs: config.wx.code2SessionTimeoutMs
})

export function createLocalWechatExchange() {
  return async function exchangeLocalWechatCode() {
    return { openid: 'local_birdora_development', unionid: null }
  }
}

const defaultExchangeCode = config.wx.localLoginEnabled
  ? createLocalWechatExchange()
  : defaultWechatClient.exchange
function newPublicIdentity() {
  const publicId = `birdora-${randomUUID().slice(0, 8)}`
  return { publicId, publicIdKey: publicId }
}

// 邮箱统一规整：去空格 + 转小写，登录/注册都走它，彻底不区分大小写
function normalizeEmail(email) {
  return email ? String(email).trim().toLowerCase() : email
}

function buildAccountWhere(email, phone) {
  const or = []
  if (email) or.push({ email })
  if (phone) or.push({ phone })
  return or
}

function parseBirthday(value) {
  if (!value) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new AppError('生日格式应为 YYYY-MM-DD')
  const birthday = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(birthday.getTime()) || birthday.toISOString().slice(0, 10) !== value) {
    throw new AppError('生日不是有效日期')
  }
  const today = new Date()
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  if (birthday.getTime() > todayUtc) throw new AppError('生日不能晚于今天')
  return birthday
}

export async function register({ email, phone, password, birthday }) {
  email = normalizeEmail(email)
  if (!email && !phone) throw new AppError('需要邮箱或手机号')
  if (!password || password.length < 6) throw new AppError('密码至少 6 位')

  const or = buildAccountWhere(email, phone)
  const exists = await prisma.user.findFirst({ where: { OR: or } })
  if (exists) throw new AppError('该账号已注册')

  const passwordHash = await hashPassword(password)
  const user = await prisma.user.create({
    data: {
      email: email || null,
      phone: phone || null,
      passwordHash,
      nickname: '观鸟新人',
      birthday: parseBirthday(birthday),
      ...newPublicIdentity()
    },
    include: { avatarMedia: true }
  })
  return { token: signToken({ userId: user.id }), user: serializeOwnUser(user) }
}

export async function login({ email, phone, password }) {
  email = normalizeEmail(email)
  const or = buildAccountWhere(email, phone)
  if (!or.length) throw new AppError('需要邮箱或手机号')
  const user = await prisma.user.findFirst({ where: { OR: or }, include: { avatarMedia: true } })
  if (!user || !user.passwordHash) throw new AppError('账号或密码错误', 401)
  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) throw new AppError('账号或密码错误', 401)
  return { token: signToken({ userId: user.id }), user: serializeOwnUser(user) }
}

function normalizeWxLoginCode(input) {
  if (input == null || input === '') throw new AppError('缺少 code')
  if (typeof input !== 'string') throw new AppError('微信登录凭证格式不正确')
  const code = input.trim()
  if (!VALID_LOGIN_CODE.test(code)) throw new AppError('微信登录凭证格式不正确')
  return code
}

function mapWechatError(error) {
  if (!(error instanceof WechatCode2SessionError)) return error
  if (error.kind === 'invalid_code') {
    return new AppError('微信登录凭证已失效，请重试', 401)
  }
  if (error.kind === 'timeout') {
    return new AppError('微信登录服务响应超时，请重试', 504)
  }
  return new AppError('微信登录服务暂不可用，请稍后重试', 502)
}

/**
 * Build the WeChat login use-case with injectable boundaries. The default
 * export below preserves the existing controller contract.
 */
export function createWxLoginService({
  prismaClient = prisma,
  exchangeCode = defaultExchangeCode,
  tokenSigner = signToken,
  publicIdentityFactory = newPublicIdentity
} = {}) {
  return async function loginWithWechat(input = {}) {
    const code = normalizeWxLoginCode(input?.code)

    let session
    try {
      session = await exchangeCode(code)
    } catch (error) {
      throw mapWechatError(error)
    }

    if (!session || !VALID_WX_IDENTIFIER.test(session.openid || '')) {
      throw new AppError('微信登录服务暂不可用，请稍后重试', 502)
    }
    if (session.unionid != null && !VALID_WX_IDENTIFIER.test(session.unionid)) {
      throw new AppError('微信登录服务暂不可用，请稍后重试', 502)
    }

    const user = await prismaClient.user.upsert({
      where: { wxOpenid: session.openid },
      update: session.unionid ? { wxUnionid: session.unionid } : {},
      create: {
        wxOpenid: session.openid,
        wxUnionid: session.unionid || null,
        nickname: '微信用户',
        ...publicIdentityFactory()
      },
      include: { avatarMedia: true }
    })

    return {
      token: tokenSigner({ userId: user.id }),
      user: serializeOwnUser(user)
    }
  }
}

export const wxLogin = createWxLoginService()

export async function getMe(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { avatarMedia: true } })
  if (!user) throw new AppError('用户不存在', 404)
  return serializeOwnUser(user)
}
