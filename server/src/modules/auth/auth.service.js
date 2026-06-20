import prisma from '../../db/prisma.js'
import { hashPassword, verifyPassword } from '../../utils/password.js'
import { signToken } from '../../utils/jwt.js'
import { AppError } from '../../utils/appError.js'
import config from '../../config/index.js'
import { randomUUID } from 'node:crypto'

// 过滤敏感字段后返回
function publicUser(u) {
  const { passwordHash, publicIdKey, ...rest } = u
  return {
    ...rest,
    avatarUrl: u.avatarMediaId ? `/media/${u.avatarMediaId}/avatar` : u.avatarUrl
  }
}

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
    }
  })
  return { token: signToken({ userId: user.id }), user: publicUser(user) }
}

export async function login({ email, phone, password }) {
  email = normalizeEmail(email)
  const or = buildAccountWhere(email, phone)
  if (!or.length) throw new AppError('需要邮箱或手机号')
  const user = await prisma.user.findFirst({ where: { OR: or } })
  if (!user || !user.passwordHash) throw new AppError('账号或密码错误', 401)
  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) throw new AppError('账号或密码错误', 401)
  return { token: signToken({ userId: user.id }), user: publicUser(user) }
}

export async function wxLogin({ code }) {
  if (!config.wx.appid || !config.wx.appsecret) {
    throw new AppError('微信登录未配置（缺少 appid/appsecret）', 500)
  }
  if (!code) throw new AppError('缺少 code')

  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${config.wx.appid}&secret=${config.wx.appsecret}&js_code=${code}&grant_type=authorization_code`
  const resp = await fetch(url)
  const data = await resp.json()
  if (data.errcode) throw new AppError(`微信登录失败: ${data.errmsg}`, 400)

  const { openid, unionid } = data
  let user = await prisma.user.findUnique({ where: { wxOpenid: openid } })
  if (!user) {
    user = await prisma.user.create({
      data: {
        wxOpenid: openid,
        wxUnionid: unionid || null,
        nickname: '微信用户',
        ...newPublicIdentity()
      }
    })
  }
  return { token: signToken({ userId: user.id }), user: publicUser(user) }
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new AppError('用户不存在', 404)
  return publicUser(user)
}
