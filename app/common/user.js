// 当前登录用户数据层：登录时写入缓存，进页面再向后端刷新
// 以后改接口只动这个文件，页面不用改
import { get, post, put, getToken, toApiUrl } from '@/common/request.js'

const USER_KEY = 'birdora_user'
const PENDING_KEY = 'birdora_profile_pending_patch'
const PENDING_AVATAR_KEY = 'birdora_profile_pending_avatar'

function normalizeUser(user) {
  if (!user || typeof user !== 'object' || Array.isArray(user)) return {}
  return {
    ...user,
    avatarUrl: user.avatarUrl ? toApiUrl(user.avatarUrl) : user.avatarUrl
  }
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
  return normalizeUser(readStorage(USER_KEY, {}))
}

export function setCachedUser(user) {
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
  return normalizeUser(readStorage(PENDING_KEY, {}))
}

function withPendingAvatar(user) {
  const pending = readStorage(PENDING_AVATAR_KEY, null)
  return pending?.path ? { ...user, avatarUrl: pending.path } : user
}

function queueProfilePatch(patch) {
  const next = { ...getPendingProfilePatch(), ...patch }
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
  if (['birthday', 'joinedAt'].includes(key) && value) {
    return String(serverUser[key] || '').slice(0, 10) === String(value).slice(0, 10)
  }
  return sameValue(serverUser[key], value)
}

// 拉最新资料：GET /users/me，成功后回写缓存
export async function fetchProfile() {
  const user = await get('/users/me')
  return setCachedUser(withPendingAvatar({ ...normalizeUser(user), ...getPendingProfilePatch() }))
}

export async function syncPendingProfile() {
  const sent = getPendingProfilePatch()
  if (!Object.keys(sent).length) return getCachedUser()
  const serverUser = normalizeUser(await put('/users/me', sent))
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
  const localUser = setCachedUser({ ...getCachedUser(), ...patch })
  queueProfilePatch(patch)
  try {
    const user = await syncPendingProfile()
    const remaining = getPendingProfilePatch()
    const synced = Object.keys(patch).every((key) => !Object.prototype.hasOwnProperty.call(remaining, key))
    return { user, synced }
  } catch (error) {
    if (error.statusCode >= 400 && error.statusCode < 500 && error.statusCode !== 401) {
      dropQueuedPatch(patch)
      return { user: localUser, synced: false, permanent: true, error }
    }
    return { user: localUser, synced: false, error }
  }
}

function fileName(path) {
  return String(path || '').split(/[\\/]/).pop() || 'avatar.jpg'
}

function mimeType(path) {
  const ext = fileName(path).split('.').pop().toLowerCase()
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  return 'image/jpeg'
}

function readFile(path) {
  return new Promise((resolve, reject) => {
    const fs = uni.getFileSystemManager && uni.getFileSystemManager()
    if (!fs) return reject(new Error('当前环境不支持读取头像文件'))
    fs.readFile({ filePath: path, success: (res) => resolve(res.data), fail: reject })
  })
}

function putFile(url, data, contentType) {
  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method: 'PUT',
      data,
      header: { 'Content-Type': contentType },
      success: (res) => res.statusCode >= 200 && res.statusCode < 300
        ? resolve()
        : reject(new Error(`头像上传失败（${res.statusCode}）`)),
      fail: reject
    })
  })
}

async function uploadAvatar(path) {
  const type = mimeType(path)
  const data = await readFile(path)
  const signed = await post('/media/presign', { filename: fileName(path), type: 'image' })
  await putFile(signed.uploadUrl, data, type)
  return post('/media', {
    objectKey: signed.objectKey,
    type: 'image',
    mimeType: type,
    size: data.byteLength
  })
}

function removeSavedFile(path) {
  if (!path || !uni.removeSavedFile) return
  uni.removeSavedFile({ filePath: path, fail: () => {} })
}

export function persistAvatarFile(tempFilePath) {
  return new Promise((resolve, reject) => {
    if (!uni.saveFile) return reject(new Error('当前环境不支持保存头像'))
    const previous = readStorage(PENDING_AVATAR_KEY, null)
    uni.saveFile({
      tempFilePath,
      success: (res) => {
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
  const pending = readStorage(PENDING_AVATAR_KEY, null)
  if (!pending?.path) return getCachedUser()
  if (!getToken()) throw new Error('登录后才能同步头像')
  if (!pending.mediaId) {
    const media = await uploadAvatar(pending.path)
    pending.mediaId = media.id
    writeStorage(PENDING_AVATAR_KEY, pending)
  }
  const result = await saveProfilePatch({ avatarMediaId: pending.mediaId })
  if (!result.synced) throw (result.error || new Error('头像资料等待同步'))
  removeSavedFile(pending.path)
  writeStorage(PENDING_AVATAR_KEY, null)
  return result.user
}

export async function syncAllProfileChanges() {
  try {
    await syncPendingAvatar()
  } catch (e) {
    // 头像失败不阻塞普通资料字段的补交
  }
  return syncPendingProfile()
}

// 拉统计：GET /users/me/stats → { observations, species, favorites, achievements }
export function fetchStats() {
  return get('/users/me/stats')
}
