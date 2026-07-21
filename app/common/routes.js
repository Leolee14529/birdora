export const ROUTES = Object.freeze({
	WELCOME: '/pages/auth/welcome',
	HOME: '/pages/home/index',
	DIARY: '/pages/diary/index',
	PROFILE: '/pages/profile/index',
	RECOGNITION: '/pages/recognition/index',
	SPECIES: '/subpackages/species/index',
	SPECIES_DETAIL: '/subpackages/species/detail',
	DIARY_CREATE: '/subpackages/diary/create',
	AUTH_LOGIN: '/subpackages/auth/login/index',
	AUTH_BIRTH: '/subpackages/auth/birth/index',
	AUTH_EMAIL: '/subpackages/auth/email/index',
	AUTH_PASSWORD: '/subpackages/auth/password/index'
})

export const PRIMARY_ROUTES = Object.freeze([
	ROUTES.HOME,
	ROUTES.RECOGNITION,
	ROUTES.DIARY,
	ROUTES.PROFILE
])

const PRIMARY_ROUTE_SET = new Set(PRIMARY_ROUTES)

const ALLOWED_INTERNAL_PATHS = new Set([
	...Object.values(ROUTES),
	'/pages/device/index',
	'/subpackages/diary/create',
	'/subpackages/diary/detail',
	'/subpackages/device/unpaired/index',
	'/subpackages/device/pairing/index',
	'/subpackages/device/connected/index',
	'/subpackages/assets/review/index',
	'/subpackages/assets/review/detail',
	'/subpackages/map/overview',
	'/subpackages/profile/info/index',
	'/subpackages/profile/achievement/index',
	'/subpackages/profile/settings/index',
	'/subpackages/recognition/index'
])

function routePath(url) {
	return String(url || '').split('?')[0]
}

export function isPrimaryRoute(url) {
	return PRIMARY_ROUTE_SET.has(routePath(url))
}

export function switchPrimary(url) {
	return uni.redirectTo({ url: routePath(url) })
}

export function withQuery(path, query = {}) {
	const parts = Object.keys(query)
		.filter((key) => query[key] !== undefined && query[key] !== null && query[key] !== '')
		.map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(query[key])}`)
	return parts.length ? `${path}?${parts.join('&')}` : path
}

export function navigate(url) {
	if (isPrimaryRoute(url)) return switchPrimary(url)
	return uni.navigateTo({ url })
}

export function redirect(url) {
	if (isPrimaryRoute(url)) return switchPrimary(url)
	return uni.redirectTo({ url })
}

export function relaunch(url, options = {}) {
	return uni.reLaunch({ url, ...options })
}

export function safeInternalRoute(value, fallback = '') {
	let target = ''
	try { target = decodeURIComponent(value || '').trim() } catch (error) { return fallback }
	if (!target || target.includes('://') || target.startsWith('//') || target.includes('..') || target.includes('#')) return fallback
	const queryIndex = target.indexOf('?')
	const path = queryIndex < 0 ? target : target.slice(0, queryIndex)
	return ALLOWED_INTERNAL_PATHS.has(path) ? target : fallback
}

export function backOrRedirect(fallbackUrl = ROUTES.HOME) {
	const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
	if (pages.length > 1) return uni.navigateBack()
	return isPrimaryRoute(fallbackUrl) ? switchPrimary(fallbackUrl) : redirect(fallbackUrl)
}
