import apiEnvironments from './apiEnvironments.json'

const KNOWN_ENVIRONMENTS = new Set(['develop', 'trial', 'release'])

export function detectMiniProgramEnvironment() {
	try {
		if (typeof wx !== 'undefined' && typeof wx.getAccountInfoSync === 'function') {
			const envVersion = wx.getAccountInfoSync()?.miniProgram?.envVersion
			if (KNOWN_ENVIRONMENTS.has(envVersion)) return envVersion
		}
	} catch (error) {
		// DevTools initialization can briefly make account information unavailable.
	}
	return 'develop'
}

export function resolveApiBaseUrl(environment = detectMiniProgramEnvironment()) {
	return apiEnvironments[environment] || apiEnvironments.develop
}

export const API_ENVIRONMENT = detectMiniProgramEnvironment()
export const API_BASE_URL = resolveApiBaseUrl(API_ENVIRONMENT)
export const API_ENVIRONMENTS = Object.freeze({ ...apiEnvironments })
