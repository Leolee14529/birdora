// Birdora 前端 API 请求封装。开发版、体验版和正式版均通过集中配置选择 HTTPS API。
import { API_BASE_URL, API_ENVIRONMENT, API_ENVIRONMENTS } from '@/common/runtimeConfig.js'

export const API_BASES = API_ENVIRONMENTS
export const API_PROFILE = API_ENVIRONMENT
export const BASE_URL = API_BASE_URL
export const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, '')
const TOKEN_KEY = 'birdora_token'
export const SESSION_CLEARED_EVENT = 'birdora:session-cleared'
const PENDING_AVATAR_KEY = 'birdora_profile_pending_avatar'
const PRIVATE_SESSION_KEYS = Object.freeze([
  TOKEN_KEY,
  'birdora_user',
  'birdora_profile_pending_patch',
  PENDING_AVATAR_KEY,
  'birdora_review_tasks'
])
let memoryToken = ''

function readStoredValue(key) {
  try {
    return uni.getStorageSync(key)
  } catch (e) {
    return null
  }
}

function clearPrivateSessionStorage() {
  const pendingAvatar = readStoredValue(PENDING_AVATAR_KEY)
  if (pendingAvatar?.path && typeof uni.removeSavedFile === 'function') {
    try {
      uni.removeSavedFile({ filePath: pendingAvatar.path, fail: () => {} })
    } catch (e) {
      // 文件系统异常不能阻断 token 与其余账号隐私缓存的同步清理
    }
  }
  memoryToken = ''
  for (const key of PRIVATE_SESSION_KEYS) {
    try {
      uni.removeStorageSync(key)
    } catch (e) {
      // 单个 key 清理失败不能阻断其余隐私数据清理
    }
  }
  if (typeof uni.$emit === 'function') uni.$emit(SESSION_CLEARED_EVENT)
}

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
  const nextToken = token || ''
  if (!nextToken) {
    clearToken()
    return
  }
  if (getToken() !== nextToken) clearPrivateSessionStorage()
  memoryToken = nextToken
  try {
    uni.setStorageSync(TOKEN_KEY, memoryToken)
  } catch (e) {
    // 部分基础库或隐私存储异常时，当前会话仍可使用内存 token
  }
}

export function clearToken() {
  clearPrivateSessionStorage()
}

function clearRequestSession(requestToken) {
  if (requestToken && getToken() === requestToken) clearToken()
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
          clearRequestSession(token)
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
          clearRequestSession(token)
          const error = new Error('未登录或登录已过期')
          error.statusCode = 401
          reject(error)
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

export function downloadAuthenticatedFile(path, expectedToken = getToken()) {
  return new Promise((resolve, reject) => {
    if (!expectedToken || getToken() !== expectedToken) {
      const error = new Error('登录状态已变化，请重新打开日记')
      error.sessionChanged = true
      reject(error)
      return
    }
    const url = toApiUrl(path)
    if (!url.startsWith(API_ORIGIN + '/')) {
      reject(new Error('拒绝向非 Birdora 服务发送登录凭证'))
      return
    }
    uni.downloadFile({
      url,
      timeout: 30000,
      header: { Authorization: 'Bearer ' + expectedToken },
      success(res) {
        if (res.statusCode === 401) {
          clearRequestSession(expectedToken)
          const error = new Error('未登录或登录已过期')
          error.statusCode = 401
          reject(error)
        } else if (res.statusCode >= 200 && res.statusCode < 300 && res.tempFilePath) {
          if (getToken() !== expectedToken) {
            const error = new Error('登录状态已变化，请重新打开日记')
            error.sessionChanged = true
            reject(error)
            return
          }
          resolve(res.tempFilePath)
        } else {
          reject(new Error('私人照片加载失败'))
        }
      },
      fail(err) { reject(createNetworkError(err, '私人照片加载失败')) }
    })
  })
}
