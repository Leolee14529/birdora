import { verifyToken } from '../utils/jwt.js'

// JWT 鉴权：校验 Authorization: Bearer <token>，通过则挂 req.userId
export function authRequired(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) {
    return res.status(401).json({ code: 401, message: '未登录' })
  }
  try {
    const decoded = verifyToken(token)
    req.userId = decoded.userId
    next()
  } catch {
    res.status(401).json({ code: 401, message: '登录已过期，请重新登录' })
  }
}

export default authRequired
