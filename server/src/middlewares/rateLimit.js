function clientKey(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown'
}

/**
 * Small in-process limiter for sensitive endpoints. It deliberately has a
 * bounded map so spoofed client addresses cannot grow memory without limit.
 */
export function createRateLimit({
  windowMs = 60000,
  max = 30,
  maxBuckets = 10000,
  keyGenerator = clientKey,
  now = Date.now
} = {}) {
  const buckets = new Map()

  return function rateLimit(req, res, next) {
    const currentTime = now()
    const key = keyGenerator(req)
    let bucket = buckets.get(key)

    if (!bucket || bucket.resetAt <= currentTime) {
      bucket = { count: 0, resetAt: currentTime + windowMs }
      buckets.set(key, bucket)
    }

    bucket.count += 1
    const remaining = Math.max(0, max - bucket.count)
    res.setHeader('RateLimit-Limit', String(max))
    res.setHeader('RateLimit-Remaining', String(remaining))
    res.setHeader('RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)))

    if (buckets.size > maxBuckets) {
      for (const [candidateKey, candidate] of buckets) {
        if (candidate.resetAt <= currentTime || buckets.size > maxBuckets) {
          buckets.delete(candidateKey)
        }
        if (buckets.size <= maxBuckets) break
      }
    }

    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - currentTime) / 1000))
      res.setHeader('Retry-After', String(retryAfter))
      return res.status(429).json({ code: 429, message: '请求过于频繁，请稍后再试' })
    }

    next()
  }
}

export default createRateLimit
