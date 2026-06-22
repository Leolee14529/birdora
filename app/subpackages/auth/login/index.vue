<template>
	<view class="dark-shell login-page">
		<AppHeader title="" dark />
		<image class="login-page__bird" src="/static/birdora/auth-bird.jpg" mode="aspectFill" />

		<view class="login-page__content">
			<AuthIntro title="邮箱密码登录" subtitle="欢迎回来，继续你的观鸟之旅" />
			<DarkInputField v-model="email" icon="✉" placeholder="请输入邮箱" />
			<DarkInputField
				v-model="password"
				icon="♙"
				:password="!showPassword"
				:visible="showPassword"
				placeholder="请输入密码"
				toggleable
				@toggle="showPassword = !showPassword"
			/>

			<view class="login-page__links">
				<text class="login-page__register" @click="openRegister">注册 ›</text>
			</view>

			<button class="primary-button login-page__button" @click="login">登录</button>
			<FormErrorText :message="errorText" dark />
			<AgreementRow :checked="agreed" dark @toggle="agreed = !agreed" />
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

export default {
	components: { AgreementRow, AppHeader, AuthIntro, DarkInputField, FormErrorText },
	data() {
		return {
			email: '',
			password: '',
			errorText: '',
			showPassword: false,
			agreed: false
		}
	},
	methods: {
		async login() {
			if (!this.agreed) {
				this.errorText = '请先阅读并同意用户协议与隐私政策'
				return
			}
			if (!/.+@.+\..+/.test(this.email)) {
				this.errorText = '请输入有效的邮箱地址'
				return
			}
			if (this.password.length < 6) {
				this.errorText = '密码至少需要 6 个字符'
				return
			}
			this.errorText = ''
			try {
				const data = await post('/auth/login', { email: this.email, password: this.password }, { auth: false })
				setToken(data.token)
				setCachedUser(data.user)
				uni.reLaunch({ url: '/pages/home/index' })
			} catch (error) {
				this.errorText = error.message || '登录失败，请检查账号密码'
			}
		},
		openRegister() {
			uni.redirectTo({ url: '/subpackages/auth/birth/index' })
		}
	}
}
</script>

<style scoped>
.login-page {
	position: relative;
	padding-bottom: calc(48rpx + constant(safe-area-inset-bottom));
	padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
	overflow-x: hidden;
	overflow-y: auto;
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
	color: #ffffff;
}

.login-page__button {
	margin-bottom: 22rpx;
}
</style>
