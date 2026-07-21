<template>
	<view class="dark-shell password-page">
		<AppHeader title="" dark />
		<AuthIntro title="创建密码" subtitle="请输入 8-16 个字符的密码，包含字母、数字和符号。" />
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
		<DarkInputField
			v-model="confirmPassword"
			icon="/static/birdora/icons/lock-key.svg"
			:password="!showConfirm"
			:visible="showConfirm"
			:error="confirmPasswordError"
			placeholder="再次确认密码"
			toggleable
			@input="confirmPasswordError = ''"
			@toggle="showConfirm = !showConfirm"
		/>
		<FormErrorText :message="errorText" dark />

		<button
			class="primary-button password-page__button"
			hover-class="primary-button--pressed"
			:loading="submitting"
			:disabled="submitting"
			@click="finish"
		>
			{{ submitting ? '正在创建…' : '创建账号' }}
		</button>
		<view class="password-page__agreement">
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
import { relaunch, ROUTES, safeInternalRoute } from '@/common/routes.js'

export default {
	components: { AgreementRow, AppHeader, AuthIntro, DarkInputField, FormErrorText },
	data() {
		return {
			email: '',
			birthday: '',
			redirect: ROUTES.HOME,
			password: '',
			confirmPassword: '',
			passwordError: '',
			confirmPasswordError: '',
			errorText: '',
			showPassword: false,
			showConfirm: false,
			agreed: false,
			submitting: false
		}
	},
	onLoad(options) {
		this.email = options.email ? decodeURIComponent(options.email) : ''
		this.birthday = options.birthday ? decodeURIComponent(options.birthday) : ''
		this.redirect = safeInternalRoute(options && options.redirect, ROUTES.HOME)
	},
	methods: {
		async finish() {
			if (this.submitting) return
			this.passwordError = ''
			this.confirmPasswordError = ''
			this.errorText = ''
			if (this.password.length < 8 || this.password.length > 16) {
				this.passwordError = '密码需要 8-16 个字符'
				return
			}
			if (this.password !== this.confirmPassword) {
				this.confirmPasswordError = '两次输入的密码不一致'
				return
			}
			if (!this.agreed) {
				this.errorText = '请先阅读并同意用户协议与隐私政策'
				return
			}
			this.submitting = true
			try {
				const data = await post('/auth/register', {
					email: this.email,
					password: this.password,
					birthday: this.birthday || undefined
				}, { auth: false })
				setToken(data.token)
				setCachedUser(data.user)
				relaunch(this.redirect)
			} catch (error) {
				this.errorText = error.message || '账号创建失败，请稍后重试'
			} finally {
				this.submitting = false
			}
		},
		toggleAgreement() {
			this.agreed = !this.agreed
			this.errorText = ''
		}
	}
}
</script>

<style scoped>
.password-page {
	position: relative;
}

.password-page__button {
	margin-top: 36rpx;
}

.password-page__agreement {
	position: absolute;
	right: 28rpx;
	bottom: calc(40rpx + env(safe-area-inset-bottom));
	left: 28rpx;
}
</style>
