<template>
	<view class="welcome">
		<image class="welcome__background" src="/static/birdora/welcome-bg.jpg" mode="aspectFill" />
		<view class="welcome__shade"></view>
		<view class="welcome__content">
			<WelcomeBrand class="welcome__brand-host" />
			<view class="welcome__bottom">
				<WechatLoginPanel class="welcome__login-host" :redirect="redirect" @email="openLogin" />
				<text class="welcome__register" @click="openRegister">创建邮箱账号</text>
			</view>
		</view>
	</view>
</template>

<script>
import WelcomeBrand from '@/components/auth/WelcomeBrand.vue'
import WechatLoginPanel from '@/components/auth/WechatLoginPanel.vue'
import { navigate, ROUTES, safeInternalRoute, withQuery } from '@/common/routes.js'

export default {
	components: { WelcomeBrand, WechatLoginPanel },
	data() {
		return { redirect: '' }
	},
	onLoad(options) {
		this.redirect = safeInternalRoute(options && options.redirect)
	},
	methods: {
		openLogin() {
			navigate(withQuery(ROUTES.AUTH_LOGIN, { redirect: this.redirect }))
		},
		openRegister() {
			navigate(withQuery(ROUTES.AUTH_BIRTH, { redirect: this.redirect }))
		}
	}
}
</script>

<style scoped>
.welcome {
	position: relative;
	min-height: 100vh;
	overflow: auto;
	background: #0a1711;
	color: #ffffff;
}

.welcome__background,
.welcome__shade {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.welcome__shade {
	background: linear-gradient(180deg, rgba(9, 27, 20, 0.12) 0%, rgba(7, 19, 14, 0.05) 48%, rgba(5, 14, 10, 0.9) 100%);
}

.welcome__content {
	position: relative;
	z-index: 1;
	min-height: 100vh;
	padding: 0 54rpx calc(58rpx + env(safe-area-inset-bottom));
	display: flex;
	flex-direction: column;
	justify-content: space-between;
}

.welcome__brand-host,
.welcome__login-host {
	display: block;
	width: 100%;
}

.welcome__bottom {
	position: relative;
	z-index: 2;
	width: 100%;
	padding-top: 48rpx;
}

.welcome__register {
	display: block;
	margin-top: 24rpx;
	color: rgba(255, 255, 255, 0.68);
	font-size: 24rpx;
	text-align: center;
}
</style>
