import { AppError } from '../utils/appError.js'

// 404 兜底
export function notFound(req, res) {
  res.status(404).json({ code: 404, message: '接口不存在' })
}

// 统一错误处理：业务错误用 err.status，其余按 500
export function errorHandler(err, req, res, next) {
  const operational = err instanceof AppError
  const status = operational ? err.status : 500
  const message = operational ? err.message : '服务器内部错误'
  if (status >= 500) {
    console.error('[ERROR]', {
      name: err?.name || 'Error',
      method: req.method,
      path: req.originalUrl
    })
  }
  res.status(status).json({ code: status, message })
}
