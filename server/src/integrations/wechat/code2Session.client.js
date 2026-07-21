const DEFAULT_ENDPOINT = 'https://api.weixin.qq.com/sns/jscode2session'

const VALID_IDENTIFIER = /^[A-Za-z0-9_-]{6,128}$/
const INVALID_CODE_ERRORS = new Set([40029, 40163, 41008])

export class WechatCode2SessionError extends Error {
  constructor(kind) {
    super('WeChat code2Session request failed')
    this.name = 'WechatCode2SessionError'
    this.kind = kind
  }
}

function normalizeCredential(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeIdentifier(value, required = true) {
  if (value == null && !required) return null
  if (typeof value !== 'string' || !VALID_IDENTIFIER.test(value)) {
    throw new WechatCode2SessionError('invalid_response')
  }
  return value
}

function parseTimeout(value) {
  const timeoutMs = Number(value)
  return Number.isSafeInteger(timeoutMs) && timeoutMs > 0 ? timeoutMs : 5000
}

/**
 * Create an isolated code2Session gateway. Dependencies are injectable so the
 * auth service can be tested without calling WeChat or exposing credentials.
 */
export function createWechatCode2SessionClient({
  appid,
  appsecret,
  fetchImpl = globalThis.fetch,
  endpoint = DEFAULT_ENDPOINT,
  timeoutMs = 5000
} = {}) {
  const normalizedAppid = normalizeCredential(appid)
  const normalizedAppsecret = normalizeCredential(appsecret)
  const requestTimeoutMs = parseTimeout(timeoutMs)

  return {
    async exchange(code) {
      if (!normalizedAppid || !normalizedAppsecret || typeof fetchImpl !== 'function') {
        throw new WechatCode2SessionError('not_configured')
      }

      const url = new URL(endpoint)
      url.searchParams.set('appid', normalizedAppid)
      url.searchParams.set('secret', normalizedAppsecret)
      url.searchParams.set('js_code', code)
      url.searchParams.set('grant_type', 'authorization_code')

      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), requestTimeoutMs)

      let response
      try {
        response = await fetchImpl(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal
        })
      } catch (error) {
        const kind = error?.name === 'AbortError' || controller.signal.aborted
          ? 'timeout'
          : 'unavailable'
        throw new WechatCode2SessionError(kind)
      } finally {
        clearTimeout(timer)
      }

      if (!response?.ok) throw new WechatCode2SessionError('unavailable')

      let payload
      try {
        payload = await response.json()
      } catch {
        throw new WechatCode2SessionError('invalid_response')
      }

      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new WechatCode2SessionError('invalid_response')
      }

      if (payload.errcode) {
        const kind = INVALID_CODE_ERRORS.has(Number(payload.errcode))
          ? 'invalid_code'
          : 'rejected'
        throw new WechatCode2SessionError(kind)
      }

      return {
        openid: normalizeIdentifier(payload.openid),
        unionid: normalizeIdentifier(payload.unionid, false)
      }
    }
  }
}

export default createWechatCode2SessionClient
