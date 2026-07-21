// 当前登录用户数据层：登录时写入缓存，进页面再向后端刷新
// 以后改接口只动这个文件，页面不用改
import { get, put, getToken, toApiUrl } from '@/common/request.js'
import { uploadProfileAvatar } from '@/common/profileAvatarUpload.js'

const USER_KEY = 'birdora_user'
const PENDING_KEY = 'birdora_profile_pending_patch'
const PENDING_AVATAR_KEY = 'birdora_profile_pending_avatar'
const EDITABLE_PROFILE_KEYS = new Set([
  'publicId',
  'nickname',
  'gender',
  'birthday',
  'region',
  'signature',
  'avatarMediaId'
])

function unauthorizedError() {
  const error = new Error('登录后才能访问个人资料')
  error.statusCode = 401
  return error
}

function requireSessionToken() {
  const token = getToken()
  if (!token) throw unauthorizedError()
  return token
}

function assertCurrentSession(token) {
  if (!token || getToken() !== token) throw unauthorizedError()
}

function unauthorizedResult(error = unauthorizedError()) {
  return { user: {}, synced: false, unauthorized: true, error }
}

function normalizeUser(user) {
  if (!user || typeof user !== 'object' || Array.isArray(user)) return {}
  const normalized = { ...user }
  if (user.avatarUrl) normalized.avatarUrl = toApiUrl(user.avatarUrl)
  return normalized
}

function sanitizeProfilePatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return {}
  const sanitized = {}
  for (const [key, value] of Object.entries(patch)) {
    if (EDITABLE_PROFILE_KEYS.has(key)) sanitized[key] = value
  }
  return sanitized
}

function readStorage(key, fallback) {
  try {
    return uni.getStorageSync(key) || fallback
  } catch (e) {
    return fallback
  }
}

function writeStorage(key, value) {
  try {
    if (value && (typeof value !== 'object' || Object.keys(value).length)) uni.setStorageSync(key, value)
    else uni.removeStorageSync(key)
  } catch (e) {
    // 隐私存储不可用时仍允许当前页面继续使用内存数据
  }
}

// 读本地缓存的用户（登录时 setStorageSync 写入），无则返回空对象
export function getCachedUser() {
  if (!getToken()) return {}
  return normalizeUser(readStorage(USER_KEY, {}))
}

export function setCachedUser(user) {
  if (!getToken()) {
    writeStorage(USER_KEY, null)
    return {}
  }
  const normalized = normalizeUser(user)
  writeStorage(USER_KEY, normalized)
  return normalized
}

export function clearUserData() {
	const pendingAvatar = readStorage(PENDING_AVATAR_KEY, null)
	if (pendingAvatar?.path && uni.removeSavedFile) {
		uni.removeSavedFile({ filePath: pendingAvatar.path, fail: () => {} })
	}
  writeStorage(USER_KEY, null)
  writeStorage(PENDING_KEY, null)
  writeStorage(PENDING_AVATAR_KEY, null)
}

export function getPendingProfilePatch() {
  if (!getToken()) return {}
  const stored = readStorage(PENDING_KEY, {})
  const sanitized = sanitizeProfilePatch(stored)
  if (!sameValue(stored, sanitized)) writeStorage(PENDING_KEY, sanitized)
  return sanitized
}

function withPendingAvatar(user) {
  if (!getToken()) return {}
  const pending = readStorage(PENDING_AVATAR_KEY, null)
  return pending?.path ? { ...user, avatarUrl: pending.path } : user
}

function queueProfilePatch(patch) {
  const next = { ...getPendingProfilePatch(), ...sanitizeProfilePatch(patch) }
  writeStorage(PENDING_KEY, next)
  return next
}

function dropQueuedPatch(patch) {
  const current = getPendingProfilePatch()
  for (const [key, value] of Object.entries(patch)) {
    if (sameValue(current[key], value)) delete current[key]
  }
  writeStorage(PENDING_KEY, current)
}

function sameValue(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}

function serverReflects(serverUser, key, value) {
  if (!Object.prototype.hasOwnProperty.call(serverUser, key)) return false
  if (key === 'birthday' && value) {
    return String(serverUser[key] || '').slice(0, 10) === String(value).slice(0, 10)
  }
  return sameValue(serverUser[key], value)
}

// 拉最新资料：GET /users/me，成功后回写缓存
export async function fetchProfile() {
  const sessionToken = requireSessionToken()
  const user = await get('/users/me')
  assertCurrentSession(sessionToken)
  return setCachedUser(withPendingAvatar({ ...normalizeUser(user), ...getPendingProfilePatch() }))
}

export async function syncPendingProfile() {
  const sessionToken = requireSessionToken()
  const sent = getPendingProfilePatch()
  if (!Object.keys(sent).length) return getCachedUser()
  const serverUser = normalizeUser(await put('/users/me', sent))
  assertCurrentSession(sessionToken)
  const latest = getPendingProfilePatch()
  const remaining = {}
  for (const [key, value] of Object.entries(latest)) {
    if (
      !Object.prototype.hasOwnProperty.call(sent, key) ||
      !sameValue(value, sent[key]) ||
      !serverReflects(serverUser, key, sent[key])
    ) remaining[key] = value
  }
  writeStorage(PENDING_KEY, remaining)
  return setCachedUser(withPendingAvatar({ ...serverUser, ...remaining }))
}

export async function saveProfilePatch(patch) {
  let sessionToken
  try {
    sessionToken = requireSessionToken()
  } catch (error) {
    return unauthorizedResult(error)
  }
  const sanitized = sanitizeProfilePatch(patch)
  if (Object.keys(sanitized).length !== Object.keys(patch || {}).length) {
    const error = new Error('包含不可编辑的资料字段')
    error.statusCode = 400
    return { user: getCachedUser(), synced: false, permanent: true, error }
  }
  const localUser = setCachedUser({ ...getCachedUser(), ...sanitized })
  queueProfilePatch(sanitized)
  try {
    const user = await syncPendingProfile()
    assertCurrentSession(sessionToken)
    const remaining = getPendingProfilePatch()
    const synced = Object.keys(sanitized).every((key) => !Object.prototype.hasOwnProperty.call(remaining, key))
    return { user, synced }
  } catch (error) {
    if (error.statusCode === 401 || !getToken() || getToken() !== sessionToken) return unauthorizedResult(error)
    if (error.statusCode >= 400 && error.statusCode < 500 && error.statusCode !== 401) {
      dropQueuedPatch(sanitized)
      return { user: localUser, synced: false, permanent: true, error }
    }
    return { user: localUser, synced: false, error }
  }
}

function removeSavedFile(path) {
  if (!path || !uni.removeSavedFile) return
  uni.removeSavedFile({ filePath: path, fail: () => {} })
}

export function persistAvatarFile(tempFilePath) {
  let sessionToken
  try {
    sessionToken = requireSessionToken()
  } catch (error) {
    return Promise.reject(error)
  }
  return new Promise((resolve, reject) => {
    if (!uni.saveFile) return reject(new Error('当前环境不支持保存头像'))
    const previous = readStorage(PENDING_AVATAR_KEY, null)
    uni.saveFile({
      tempFilePath,
      success: (res) => {
        try {
          assertCurrentSession(sessionToken)
        } catch (error) {
          removeSavedFile(res.savedFilePath)
          reject(error)
          return
        }
        if (previous?.path && previous.path !== res.savedFilePath) removeSavedFile(previous.path)
        const pending = { path: res.savedFilePath, mediaId: null }
        writeStorage(PENDING_AVATAR_KEY, pending)
        setCachedUser({ ...getCachedUser(), avatarUrl: pending.path })
        resolve(pending.path)
      },
      fail: reject
    })
  })
}

export async function syncPendingAvatar() {
  const sessionToken = requireSessionToken()
  const pending = readStorage(PENDING_AVATAR_KEY, null)
  if (!pending?.path) return getCachedUser()
  if (!pending.mediaId) {
    const media = await uploadProfileAvatar(pending.path, () => assertCurrentSession(sessionToken))
    assertCurrentSession(sessionToken)
    pending.mediaId = media.id
    writeStorage(PENDING_AVATAR_KEY, pending)
  }
  const result = await saveProfilePatch({ avatarMediaId: pending.mediaId })
  if (result.unauthorized) throw result.error
  assertCurrentSession(sessionToken)
  if (!result.synced) throw (result.error || new Error('头像资料等待同步'))
  removeSavedFile(pending.path)
  writeStorage(PENDING_AVATAR_KEY, null)
  return result.user
}

export async function syncAllProfileChanges() {
  try {
    await syncPendingAvatar()
  } catch (e) {
    if (e.statusCode === 401) throw e
    // 头像失败不阻塞普通资料字段的补交
  }
  return syncPendingProfile()
}

// 拉统计：GET /users/me/stats → { observations, species, favorites, achievements }
export async function fetchStats() {
  const sessionToken = requireSessionToken()
  const stats = await get('/users/me/stats')
  assertCurrentSession(sessionToken)
  return stats
}
