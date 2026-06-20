// 404 兜底
export function notFound(req, res) {
  res.status(404).json({ code: 404, message: '接口不存在' })
}

// 统一错误处理：业务错误用 err.status，其余按 500
export function errorHandler(err, req, res, next) {
  const status = err.status || 500
  const message = err.message || '服务器内部错误'
  if (status >= 500) console.error('[ERROR]', err)
  res.status(status).json({ code: status, message })
}
