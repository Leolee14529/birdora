<template>
	<view class="dark-shell auth-step">
		<AppHeader title="" dark />
		<AuthIntro title="创建账号" subtitle="设置你的出生日期" />

		<view class="birth-field">
			<text>出生日期</text>
			<text>{{ selectedDate }}</text>
		</view>
		<text class="minor-notice">未满14周岁的用户，请在监护人阅读并同意用户协议和隐私政策后继续注册。</text>
		<button class="primary-button" @click="next">下一步</button>
		<BirthCalendar v-model="selectedDate" />
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import AuthIntro from '@/components/auth/AuthIntro.vue'
import BirthCalendar from '@/components/auth/BirthCalendar.vue'
import { navigate, ROUTES, safeInternalRoute, withQuery } from '@/common/routes.js'

export default {
	components: { AppHeader, AuthIntro, BirthCalendar },
	data() {
		return {
			selectedDate: '2000-01-01',
			redirect: ''
		}
	},
	onLoad(options) {
		this.redirect = safeInternalRoute(options && options.redirect)
	},
	methods: {
		next() {
			navigate(withQuery(ROUTES.AUTH_EMAIL, { birthday: this.selectedDate, redirect: this.redirect }))
		}
	}
}
</script>

<style scoped>
.birth-field {
	display: flex;
	height: 84rpx;
	margin-bottom: 28rpx;
	align-items: center;
	justify-content: space-between;
	padding: 0 25rpx;
	border-radius: 15rpx;
	background: rgba(255, 255, 255, 0.055);
	color: rgba(255, 255, 255, 0.76);
	font-size: 24rpx;
}

.minor-notice {
	display: block;
	margin: -8rpx 4rpx 28rpx;
	color: rgba(255, 255, 255, 0.62);
	font-size: 22rpx;
	line-height: 1.6;
}
</style>
