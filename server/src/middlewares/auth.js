import { verifyToken } from '../utils/jwt.js'
import prisma from '../db/prisma.js'
import { isAccountTombstone } from '../modules/user/accountState.js'

// JWT 鉴权：校验 Authorization: Bearer <token>，通过则挂 req.userId
export async function authRequired(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) {
    return res.status(401).json({ code: 401, message: '未登录' })
  }
  let decoded
  try {
    decoded = verifyToken(token)
  } catch {
    return res.status(401).json({ code: 401, message: '登录已过期，请重新登录' })
  }
  try {
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { publicIdKey: true }
    })
    if (!user || isAccountTombstone(user.publicIdKey)) {
      return res.status(401).json({ code: 401, message: '登录已失效，请重新登录' })
    }
    req.userId = decoded.userId
    next()
  } catch (error) {
    next(error)
  }
}

export default authRequired
