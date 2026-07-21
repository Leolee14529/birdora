<template>
	<view class="dark-shell login-page">
		<AppHeader title="" dark />
		<image class="login-page__bird" src="/static/birdora/auth-bird.jpg" mode="aspectFill" />

		<view class="login-page__content">
			<AuthIntro title="邮箱密码登录" subtitle="欢迎回来，继续你的观鸟之旅" />
			<DarkInputField
				v-model="email"
				icon="/static/birdora/icons/envelope.svg"
				:error="emailError"
				placeholder="请输入邮箱"
				@input="emailError = ''"
			/>
			<DarkInputField
				v-model="password"
				icon="/static/birdora/icons/lock-key.svg"
				:password="!showPassword"
				:visible="showPassword"
				:error="passwordError"
				placeholder="请输入密码"
				toggleable
				@input="passwordError = ''"
				@toggle="showPassword = !showPassword"
			/>

			<view class="login-page__links">
				<button class="login-page__register" @click="openRegister">
					<text>注册</text>
					<image src="/static/birdora/icons/caret-left-white.svg" mode="aspectFit" aria-hidden="true" />
				</button>
			</view>

			<button
				class="primary-button login-page__button"
				hover-class="primary-button--pressed"
				:loading="submitting"
				:disabled="submitting"
				@click="login"
			>
				{{ submitting ? '正在登录…' : '登录' }}
			</button>
			<FormErrorText :message="errorText" dark />
			<AgreementRow :checked="agreed" dark @toggle="toggleAgreement" />
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import AgreementRow from '@/components/common/AgreementRow.vue'
import FormErrorText from '@/components/common/FormErrorText.vue'
import AuthIntro from '@/components/auth/AuthIntro.vue'
import DarkInputField from '@/components/auth/DarkInputField.vue'
import { post, setToken } from '@/common/request.js'
import { setCachedUser } from '@/common/user.js'
import { redirect, relaunch, ROUTES, safeInternalRoute, withQuery } from '@/common/routes.js'

export default {
	components: { AgreementRow, AppHeader, AuthIntro, DarkInputField, FormErrorText },
	data() {
		return {
			email: '',
			password: '',
			redirect: ROUTES.HOME,
			emailError: '',
			passwordError: '',
			errorText: '',
			showPassword: false,
			agreed: false,
			submitting: false
		}
	},
	onLoad(options) {
		this.redirect = safeInternalRoute(options && options.redirect, ROUTES.HOME)
	},
	methods: {
		async login() {
			if (this.submitting) return
			this.emailError = ''
			this.passwordError = ''
			this.errorText = ''
			if (!/.+@.+\..+/.test(this.email)) {
				this.emailError = '请输入有效的邮箱地址'
				return
			}
			if (this.password.length < 6) {
				this.passwordError = '密码至少需要 6 个字符'
				return
			}
			if (!this.agreed) {
				this.errorText = '请先阅读并同意用户协议与隐私政策'
				return
			}
			this.submitting = true
			try {
				const data = await post('/auth/login', { email: this.email, password: this.password }, { auth: false })
				setToken(data.token)
				setCachedUser(data.user)
				relaunch(this.redirect)
			} catch (error) {
				this.errorText = error.message || '登录失败，请检查账号密码'
			} finally {
				this.submitting = false
			}
		},
		openRegister() {
			redirect(withQuery(ROUTES.AUTH_BIRTH, { redirect: this.redirect }))
		},
		toggleAgreement() {
			this.agreed = !this.agreed
			this.errorText = ''
		}
	}
}
</script>

<style scoped>
.login-page {
	position: relative;
	overflow: hidden;
}

.login-page__bird {
	position: absolute;
	top: 155rpx;
	right: -20rpx;
	width: 290rpx;
	height: 390rpx;
	border-radius: 50%;
	opacity: 0.56;
}

.login-page__content {
	position: relative;
	z-index: 1;
	margin-top: 50rpx;
}

.login-page__links {
	display: flex;
	margin: 30rpx 0 70rpx;
	justify-content: flex-end;
	color: rgba(255, 255, 255, 0.7);
	font-size: 22rpx;
}

.login-page__register {
	display: flex;
	min-height: 56rpx;
	align-items: center;
	color: #ffffff;
}

.login-page__register image {
	width: 24rpx;
	height: 24rpx;
	margin-left: 6rpx;
	transform: rotate(180deg);
}

.login-page__button {
	margin-bottom: 22rpx;
}
</style>
