import { API_ORIGIN, downloadAuthenticatedFile, getToken, toApiUrl } from './request.js'

const PRIVATE_MEDIA_PATH = /\/api\/media\/(?:content|public)\//
const LOCAL_MEDIA_PATH = /^(?:wxfile:\/\/|\/(?:static|subpackages)\/)/
const MAX_CACHE_ENTRIES = 64
const cache = new Map()

export function clearPrivateMediaCache() {
	cache.clear()
}

export function isPrivateMediaUrl(path) {
	const value = String(path || '')
	if (!PRIVATE_MEDIA_PATH.test(value)) return false
	return value.startsWith('/api/') || value.startsWith(`${API_ORIGIN}/api/`)
}

function cacheResult(key, promise) {
	cache.set(key, promise)
	if (cache.size > MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value)
	return promise
}

export async function resolvePrivateMedia(path, fallback = '') {
	if (!path) return fallback
	const source = String(path)
	if (LOCAL_MEDIA_PATH.test(source)) return source
	const url = toApiUrl(source)
	if (!isPrivateMediaUrl(url)) return fallback
	const token = getToken()
	if (!token) return fallback
	const key = `${token}\n${url}`
	if (cache.has(key)) return cache.get(key)
	const promise = downloadAuthenticatedFile(url, token).catch((error) => {
		cache.delete(key)
		throw error
	})
	return cacheResult(key, promise)
}
