// 业务错误：抛出后由 errorHandler 统一捕获，带 HTTP 状态码
export class AppError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

// 包装 async 路由处理器，自动把 reject 转给 next(err)
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)

// 统一成功响应
export const ok = (res, data = null, message = 'ok') =>
  res.json({ code: 0, message, data })
