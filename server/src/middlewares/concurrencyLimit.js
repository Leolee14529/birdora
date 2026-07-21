function defaultKey(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown'
}

// 对高内存请求做“在途”限制。解析阶段在 finish/close 释放；后台处理开始后
// 必须等 service Promise settle。Map 只保存活跃 key，不随历史请求增长。
export function createConcurrencyLimit({
  globalMax = 4,
  perKeyMax = 1,
  keyGenerator = defaultKey
} = {}) {
  let globalActive = 0
  const activeByKey = new Map()

  return function concurrencyLimit(req, res, next) {
    const key = keyGenerator(req)
    const keyActive = activeByKey.get(key) || 0
    if (keyActive >= perKeyMax) {
      return res.status(429).json({ code: 429, message: '已有图片正在处理，请稍后再试' })
    }
    if (globalActive >= globalMax) {
      return res.status(503).json({ code: 503, message: '图片处理繁忙，请稍后再试' })
    }

    globalActive += 1
    activeByKey.set(key, keyActive + 1)
    let released = false
    let workStarted = false
    const release = () => {
      if (released) return
      released = true
      globalActive -= 1
      const remaining = (activeByKey.get(key) || 1) - 1
      if (remaining > 0) activeByKey.set(key, remaining)
      else activeByKey.delete(key)
    }
    req.markConcurrencyWorkStarted = () => { workStarted = true }
    req.releaseConcurrencySlot = release
    res.once('finish', release)
    // 客户端断开只代表 HTTP 响应关闭；Sharp/MinIO Promise 可能仍在后台。
    // 工作开始后由 controller 的 finally 释放，不能在 close 时提前放行。
    res.once('close', () => {
      if (!workStarted) release()
    })
    next()
  }
}

export default createConcurrencyLimit
