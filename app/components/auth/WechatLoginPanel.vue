<template>
	<view class="wechat-login">
		<view v-if="errorText" class="wechat-login__error">
			<text class="wechat-login__error-title">登录暂时不可用</text>
			<text class="wechat-login__error-desc">{{ errorText }}</text>
			<button class="wechat-login__retry" @click="login">重试</button>
		</view>

		<button
			class="wechat-login__primary"
			:loading="isLoggingIn"
			:disabled="isLoggingIn"
			hover-class="wechat-login__primary--hover"
			@click="login"
		>
			<text>{{ isLoggingIn ? '正在登录' : '微信登录' }}</text>
		</button>

		<AgreementRow class="wechat-login__agreement-host" :checked="agreed" dark @toggle="toggleAgreement" />

		<view class="wechat-login__links">
			<text @click="openWechatPrivacy">微信隐私保护指引</text>
			<text v-if="showEmailEntry" @click="$emit('email')">邮箱密码登录</text>
			<text v-if="showGuestEntry" @click="enterGuest">暂不登录，浏览首页</text>
		</view>
	</view>
</template>

<script>
import AgreementRow from '@/components/common/AgreementRow.vue'
import { clearToken, post, setToken } from '@/common/request.js'
import { clearUserData, setCachedUser } from '@/common/user.js'

const DEFAULT_LOGIN_ERROR = '登录暂时不可用，请稍后再试'
const WX_LOGIN_TIMEOUT_MS = 12000
const WX_LOGIN_MAX_ATTEMPTS = 2
const HOME_URL = '/pages/home/index'
const ALLOWED_REDIRECTS = new Set([
	'/pages/home/index',
	'/pages/recommend/index',
	'/pages/recommend/detail',
	'/pages/device/index',
	'/pages/messages/index',
	'/pages/profile/index',
	'/subpackages/social/publish/index',
	'/subpackages/social/records/index',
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

export default {
	name: 'WechatLoginPanel',
	components: { AgreementRow },
	props: {
		redirect: { type: String, default: '' },
		fallbackUrl: { type: String, default: HOME_URL },
		showEmailEntry: { type: Boolean, default: true },
		showGuestEntry: { type: Boolean, default: true }
	},
	emits: ['email', 'guest', 'success'],
	data() {
		return {
			agreed: false,
			errorText: '',
			isLoggingIn: false
		}
	},
	methods: {
		async login() {
			if (this.isLoggingIn) return
			if (!this.agreed) {
				this.errorText = '请先阅读并同意用户协议与隐私政策'
				return
			}

			this.errorText = ''
			this.isLoggingIn = true

			try {
				const code = await this.getWechatLoginCode()
				const data = await post('/auth/wx-login', { code }, { auth: false })
				if (!data || !data.token || !data.user) throw new Error(DEFAULT_LOGIN_ERROR)

				setToken(data.token)
				setCachedUser(data.user)
				this.$emit('success', data)
				this.goNext()
			} catch (error) {
				console.error('wechat login failed', error)
				this.errorText = this.getFriendlyError(error)
			} finally {
				this.isLoggingIn = false
			}
		},
		getWechatLoginCode(attempt = 1) {
			return new Promise((resolve, reject) => {
				let settled = false
				const timer = setTimeout(() => {
					if (settled) return
					settled = true
					reject(new Error('微信登录超时，请稍后重试'))
				}, WX_LOGIN_TIMEOUT_MS)

				const finish = (callback) => {
					if (settled) return
					settled = true
					clearTimeout(timer)
					callback()
				}

				uni.login({
					provider: 'weixin',
					success: (res) => {
						if (res && res.code) {
							finish(() => resolve(res.code))
							return
						}
						finish(() => reject(new Error(DEFAULT_LOGIN_ERROR)))
					},
					fail: (error) => {
						console.error('[wechat-login] uni.login failed', error)
						finish(() => reject(new Error(DEFAULT_LOGIN_ERROR)))
					}
				})
			}).catch((error) => {
				if (attempt >= WX_LOGIN_MAX_ATTEMPTS) throw error
				return new Promise((resolve) => {
					setTimeout(resolve, 600)
				}).then(() => this.getWechatLoginCode(attempt + 1))
			})
		},
		goNext() {
			const target = this.getSafeRedirect() || this.getSafeFallback()
			uni.reLaunch({
				url: target,
				fail: () => {
					if (target !== HOME_URL) uni.reLaunch({ url: HOME_URL })
				}
			})
		},
		getSafeRedirect() {
			return this.getSafeInternalUrl(this.redirect)
		},
		getSafeFallback() {
			return this.getSafeInternalUrl(this.fallbackUrl) || HOME_URL
		},
		getSafeInternalUrl(value) {
			let target = ''
			try {
				target = decodeURIComponent(value || '')
			} catch (error) {
				return ''
			}
			target = target.trim()
			if (!target || target.includes('://') || target.startsWith('//') || target.includes('..') || target.includes('#')) return ''
			const queryIndex = target.indexOf('?')
			const path = queryIndex === -1 ? target : target.slice(0, queryIndex)
			const query = queryIndex === -1 ? '' : target.slice(queryIndex + 1)
			if (!ALLOWED_REDIRECTS.has(path)) return ''
			return query ? `${path}?${query}` : path
		},
		toggleAgreement() {
			this.agreed = !this.agreed
			this.errorText = ''
		},
		openWechatPrivacy() {
			if (!uni.openPrivacyContract) {
				this.errorText = '当前微信版本暂不支持打开官方隐私指引'
				return
			}
			uni.openPrivacyContract({
				fail: (error) => {
					this.errorText = error && error.errMsg ? error.errMsg : '微信隐私保护指引暂时无法打开'
				}
			})
		},
		enterGuest() {
			clearToken()
			clearUserData()
			this.$emit('guest')
			uni.reLaunch({ url: HOME_URL })
		},
		getFriendlyError(error) {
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
	}
}
</script>

<style scoped>
.wechat-login {
	position: relative;
	z-index: 2;
	display: block;
	width: 100%;
}

.wechat-login__error {
	display: flex;
	margin-bottom: 24rpx;
	padding: 24rpx 28rpx;
	flex-direction: column;
	border-radius: 28rpx;
	background: rgba(0, 0, 0, 0.28);
	box-shadow: inset 0 0 0 1rpx rgba(255, 255, 255, 0.1);
}

.wechat-login__error-title {
	color: #ffffff;
	font-size: 28rpx;
	font-weight: 650;
}

.wechat-login__error-desc {
	margin-top: 10rpx;
	color: rgba(255, 255, 255, 0.68);
	font-size: 23rpx;
	line-height: 1.5;
}

.wechat-login__retry {
	display: flex;
	width: 144rpx;
	height: 52rpx;
	margin-top: 20rpx;
	align-items: center;
	justify-content: center;
	border-radius: 999rpx;
	background: rgba(52, 211, 153, 0.16);
	color: #8af0c6;
	font-size: 23rpx;
}

.wechat-login__primary {
	position: relative;
	z-index: 3;
	display: flex;
	width: 100%;
	height: 106rpx;
	margin: 0;
	align-items: center;
	justify-content: center;
	border-radius: 30rpx;
	background-color: #2f7057;
	background: linear-gradient(90deg, #32745a, #1f6a5f);
	box-shadow: 0 20rpx 44rpx rgba(20, 95, 70, 0.28);
	color: #ffffff;
	font-size: 31rpx;
	font-weight: 650;
	letter-spacing: 1rpx;
}

.wechat-login__primary--hover {
	opacity: 0.92;
	transform: scale(0.99);
}

.wechat-login__agreement-host {
	display: block;
	width: 100%;
	margin-top: 26rpx;
}

.wechat-login__links {
	display: flex;
	padding: 28rpx 16rpx 4rpx;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 18rpx;
	color: rgba(209, 250, 229, 0.52);
	font-size: 24rpx;
	line-height: 1.45;
}

.wechat-login__links text {
	display: block;
	flex: 1 1 190rpx;
	text-align: center;
}
</style>
