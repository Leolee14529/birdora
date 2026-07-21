// Birdora 前端 API 请求封装。开发版、体验版和正式版均通过集中配置选择 HTTPS API。
import { API_BASE_URL, API_ENVIRONMENT, API_ENVIRONMENTS } from '@/common/runtimeConfig.js'

export const API_BASES = API_ENVIRONMENTS
export const API_PROFILE = API_ENVIRONMENT
export const BASE_URL = API_BASE_URL
export const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, '')
const TOKEN_KEY = 'birdora_token'
let memoryToken = ''

function createNetworkError(err, fallback) {
  const detail = err && err.errMsg ? err.errMsg : ''
  const domainBlocked = /url not in domain list/i.test(detail)
  let message = fallback || '网络错误'
  if (domainBlocked) {
    message = '网络服务配置异常，请检查小程序合法域名配置'
  } else if (detail) {
    message = detail
  }
  const error = new Error(message)
  error.networkError = true
  error.domainBlocked = domainBlocked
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
