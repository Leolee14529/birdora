<template>
	<view class="welcome">
		<image class="welcome__background" src="/static/birdora/welcome-bg.jpg" mode="aspectFill" />
		<view class="welcome__shade"></view>
		<WelcomeBrand />
		<WelcomeActions :checked="agreed" @login="openLogin" @register="openRegister" @toggle="agreed = !agreed" />
	</view>
</template>

<script>
import WelcomeActions from '@/components/auth/WelcomeActions.vue'
import WelcomeBrand from '@/components/auth/WelcomeBrand.vue'

export default {
	components: { WelcomeActions, WelcomeBrand },
	data() {
		return { agreed: false }
	},
	methods: {
		openLogin() {
			uni.navigateTo({ url: '/subpackages/auth/login/index' })
		},
		openRegister() {
			uni.navigateTo({ url: '/subpackages/auth/birth/index' })
		}
	}
}
</script>

<style scoped>
.welcome {
	position: relative;
	min-height: 100vh;
	overflow: hidden;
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
</style>
