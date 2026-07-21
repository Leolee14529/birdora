<template>
	<view class="dark-shell auth-form">
		<AppHeader title="" dark />
		<AuthIntro title="创建账号" subtitle="输入你的电子邮箱地址，暂时无需邮箱验证" />
		<DarkInputField
			v-model="email"
			icon="/static/birdora/icons/envelope.svg"
			:error="emailError"
			placeholder="请输入邮箱"
			@input="emailError = ''"
		/>
		<FormErrorText :message="errorText" dark />
		<button class="primary-button auth-form__button" hover-class="primary-button--pressed" @click="next">下一步</button>
		<view class="auth-form__agreement">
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
import { navigate, ROUTES, safeInternalRoute, withQuery } from '@/common/routes.js'

export default {
	components: { AgreementRow, AppHeader, AuthIntro, DarkInputField, FormErrorText },
	data() {
		return { email: '', birthday: '', redirect: '', emailError: '', errorText: '', agreed: false }
	},
	onLoad(options) {
		this.birthday = options.birthday ? decodeURIComponent(options.birthday) : ''
		this.redirect = safeInternalRoute(options && options.redirect)
	},
	methods: {
		next() {
			this.emailError = ''
			this.errorText = ''
			if (!/.+@.+\..+/.test(this.email)) {
				this.emailError = '请输入有效的邮箱地址'
				return
			}
			if (!this.agreed) {
				this.errorText = '请先阅读并同意用户协议与隐私政策'
				return
			}
			navigate(withQuery(ROUTES.AUTH_PASSWORD, {
				email: this.email.trim().toLowerCase(),
				birthday: this.birthday,
				redirect: this.redirect
			}))
		},
		toggleAgreement() {
			this.agreed = !this.agreed
			this.errorText = ''
		}
	}
}
</script>

<style scoped>
.auth-form {
	position: relative;
}

.auth-form__button {
	margin-top: 20rpx;
}

.auth-form__agreement {
	position: absolute;
	right: 28rpx;
	bottom: calc(40rpx + env(safe-area-inset-bottom));
	left: 28rpx;
}
</style>
