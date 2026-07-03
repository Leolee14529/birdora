// Birdora 前端 API 请求封装
// 本地调试默认连接 Windows 本机后端；真机调试需改成电脑局域网 IP。
// 发布线上包前，把 API_PROFILE 改为 'production'。
export const API_BASES = Object.freeze({
  local: 'http://127.0.0.1:3000/api',
  production: 'https://api.birdai-glasses.com/api'
})
export const API_PROFILE = 'local'
export const BASE_URL = API_BASES[API_PROFILE] || API_BASES.local
export const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, '')
const TOKEN_KEY = 'birdora_token'
let memoryToken = ''

function isLocalApi() {
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/api\/?$/i.test(BASE_URL)
}

function createNetworkError(err, fallback) {
  const detail = err && err.errMsg ? err.errMsg : ''
  const domainBlocked = /url not in domain list/i.test(detail)
  const localUnavailable = isLocalApi() && /(fail|timeout|refused|abort|interrupted)/i.test(detail)
  let message = fallback || '网络错误'
  if (domainBlocked) {
    message = isLocalApi() ? '本地接口未通过微信开发者工具合法域名校验，请关闭校验后重试' : '网络服务配置异常，请稍后重试'
  } else if (localUnavailable) {
    message = '本地后端服务不可用，请确认 127.0.0.1:3000 已启动'
  } else if (detail) {
    message = detail
  }
  const error = new Error(message)
  error.networkError = true
  error.domainBlocked = domainBlocked
  error.localUnavailable = localUnavailable
  error.detail = detail
  return error
}

export function getToken() {
  if (memoryToken) return memoryToken
  try {
    memoryToken = uni.getStorageSync(TOKEN_KEY) || ''
  } catch (e) {
    memoryToken = ''
  }
  return memoryToken
}

export function setToken(token) {
  memoryToken = token || ''
  try {
    uni.setStorageSync(TOKEN_KEY, memoryToken)
  } catch (e) {
    // 部分基础库或隐私存储异常时，当前会话仍可使用内存 token
  }
}

export function clearToken() {
  memoryToken = ''
  try {
    uni.removeStorageSync(TOKEN_KEY)
  } catch (e) {
    // 存储不可用时清理内存状态即可
  }
}

// 统一请求：自动带 JWT、解包 { code, message, data }、401 清 token
export function request(options) {
  return new Promise((resolve, reject) => {
    const token = options.auth === false ? '' : getToken()
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      timeout: options.timeout || 15000,
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(options.header || {})
      },
      success(res) {
        if (res.statusCode === 401) {
          clearToken()
          const error = new Error('未登录或登录已过期')
          error.statusCode = 401
          reject(error)
          return
        }
        const body = res.data
        if (body && body.code === 0) {
          resolve(body.data)
        } else {
          const error = new Error((body && body.message) || '请求失败')
          error.statusCode = res.statusCode
          error.code = body && body.code
          reject(error)
        }
      },
      fail(err) {
        reject(createNetworkError(err, '网络错误'))
      }
    })
  })
}

export function toApiUrl(path) {
  if (!path || /^https?:\/\//i.test(path) || path.startsWith('wxfile://')) return path
  if (path.startsWith('/api/')) return API_ORIGIN + path
  return BASE_URL + (path.startsWith('/') ? path : `/${path}`)
}

export const get = (url, data) => request({ url, method: 'GET', data })
export const post = (url, data, options = {}) => request({ ...options, url, method: 'POST', data })
export const put = (url, data) => request({ url, method: 'PUT', data })
export const del = (url, data) => request({ url, method: 'DELETE', data })

export function uploadFile(url, filePath, formData = {}) {
  return new Promise((resolve, reject) => {
    const token = getToken()
    uni.uploadFile({
      url: BASE_URL + url,
      filePath,
      name: 'file',
      formData,
      timeout: 60000,
      header: token ? { Authorization: 'Bearer ' + token } : {},
      success(res) {
        let body
        try { body = JSON.parse(res.data) } catch (e) { body = null }
        if (res.statusCode === 401) {
          clearToken()
          reject(new Error('未登录或登录已过期'))
        } else if (body && body.code === 0) {
          resolve(body.data)
        } else {
          reject(new Error((body && body.message) || '图片上传失败'))
        }
      },
      fail(err) { reject(createNetworkError(err, '图片上传失败')) }
    })
  })
}
