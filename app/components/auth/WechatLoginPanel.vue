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

		<AgreementRow :checked="agreed" dark @toggle="toggleAgreement" />

		<view class="wechat-login__links">
			<text @click="openWechatPrivacy">微信隐私保护指引</text>
			<text v-if="showEmailEntry" @click="$emit('email')">邮箱密码登录</text>
			<text v-if="showGuestEntry" @click="enterGuest">暂不登录，浏览首页</text>
		</view>
	</view>
</template>

<script>
import AgreementRow from '@/components/common/AgreementRow.vue'
import { post, setToken } from '@/common/request.js'
import { setCachedUser } from '@/common/user.js'

const DEFAULT_LOGIN_ERROR = '登录暂时不可用，请稍后再试'
const WX_LOGIN_TIMEOUT_MS = 12000
const WX_LOGIN_MAX_ATTEMPTS = 2

export default {
	name: 'WechatLoginPanel',
	components: { AgreementRow },
	props: {
		redirect: { type: String, default: '' },
		fallbackUrl: { type: String, default: '/pages/home/index' },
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
				this.errorText = error && error.message ? error.message : DEFAULT_LOGIN_ERROR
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
					fail: () => {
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
			uni.reLaunch({ url: this.getSafeRedirect() || this.fallbackUrl })
		},
		getSafeRedirect() {
			let target = ''
			try {
				target = decodeURIComponent(this.redirect || '')
			} catch (error) {
				return ''
			}
			if (!target || target.includes('://')) return ''
			if (target.startsWith('/pages/') || target.startsWith('/subpackages/')) return target
			return ''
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
			this.$emit('guest')
			uni.reLaunch({ url: this.fallbackUrl })
		}
	}
}
</script>

<style scoped>
.wechat-login {
	position: relative;
	z-index: 2;
	padding: 8rpx;
	border-radius: 42rpx;
	background: rgba(0, 0, 0, 0.12);
	backdrop-filter: blur(18rpx);
	-webkit-backdrop-filter: blur(18rpx);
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
	margin: 34rpx 0 0;
	align-items: center;
	justify-content: center;
	border-radius: 30rpx;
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

.wechat-login__links {
	display: flex;
	padding: 28rpx 16rpx 4rpx;
	align-items: center;
	justify-content: space-between;
	gap: 18rpx;
	color: rgba(209, 250, 229, 0.52);
	font-size: 24rpx;
	line-height: 1.45;
}

.wechat-login__links text {
	flex: 1;
	text-align: center;
}
</style>
