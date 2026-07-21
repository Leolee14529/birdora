import { clearToken, get, post, setToken } from '@/common/request.js'
import { clearUserData, setCachedUser } from '@/common/user.js'

const DEFAULT_LOGIN_ERROR = '登录暂时不可用，请稍后再试'
const WX_LOGIN_TIMEOUT_MS = 12000
const WX_LOGIN_MAX_ATTEMPTS = 2

let activeWechatLogin = null

function requestWechatCode(timeoutMs = WX_LOGIN_TIMEOUT_MS) {
	return new Promise((resolve, reject) => {
		let settled = false
		const timer = setTimeout(() => {
			if (settled) return
			settled = true
			reject(new Error('微信登录超时，请稍后重试'))
		}, timeoutMs)

		const finish = (callback) => {
			if (settled) return
			settled = true
			clearTimeout(timer)
			callback()
		}

		uni.login({
			provider: 'weixin',
			success: (result) => {
				if (result && result.code) {
					finish(() => resolve(result.code))
					return
				}
				finish(() => reject(new Error(DEFAULT_LOGIN_ERROR)))
			},
			fail: () => finish(() => reject(new Error(DEFAULT_LOGIN_ERROR)))
		})
	})
}

export async function getWechatLoginCode(attempt = 1) {
	try {
		return await requestWechatCode()
	} catch (error) {
		if (attempt >= WX_LOGIN_MAX_ATTEMPTS) throw error
		await new Promise((resolve) => setTimeout(resolve, 600))
		return getWechatLoginCode(attempt + 1)
	}
}

function assertLoginPayload(payload) {
	if (!payload || typeof payload.token !== 'string' || !payload.token || !payload.user) {
		throw new Error(DEFAULT_LOGIN_ERROR)
	}
}

async function performWechatLogin() {
	const code = await getWechatLoginCode()
	const session = await post('/auth/wx-login', { code }, { auth: false })
	assertLoginPayload(session)

	setToken(session.token)
	setCachedUser(session.user)

	try {
		// A successful exchange is followed by an authenticated call so the UI only
		// accepts sessions that are usable by the rest of the application.
		const authenticatedUser = await get('/auth/me')
		return { ...session, user: setCachedUser(authenticatedUser) }
	} catch (error) {
		clearSession()
		throw error
	}
}

export function loginWithWechat() {
	if (activeWechatLogin) return activeWechatLogin
	activeWechatLogin = performWechatLogin().finally(() => {
		activeWechatLogin = null
	})
	return activeWechatLogin
}

export function clearSession() {
	clearToken()
	clearUserData()
}

export function getWechatLoginErrorMessage(error) {
	if (!error) return DEFAULT_LOGIN_ERROR
	if (error.domainBlocked) return '网络服务配置异常，请稍后重试'
	if (error.networkError) return '网络连接异常，请检查网络后重试'
	if (error.statusCode >= 500) return DEFAULT_LOGIN_ERROR
	if (error.statusCode === 401) return '登录状态已失效，请重新登录'
	if (error.message && /超时/.test(error.message)) return error.message
	if (error.message && /code|appid|appsecret|secret|微信登录未配置/i.test(error.message)) return DEFAULT_LOGIN_ERROR
	if (error.message && /微信登录失败|凭证/.test(error.message)) return '微信登录凭证已失效，请重试'
	return error.message || DEFAULT_LOGIN_ERROR
}
