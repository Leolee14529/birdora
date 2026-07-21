<template>
	<view class="auth-intro">
		<text class="auth-intro__title">{{ title }}</text>
		<text class="auth-intro__subtitle">{{ subtitle }}</text>
	</view>
</template>

<script>
export default {
	name: 'AuthIntro',
	props: {
		title: { type: String, required: true },
		subtitle: { type: String, required: true }
	}
}
</script>

<style scoped>
.auth-intro__title {
	display: block;
	margin-top: 48rpx;
	font-size: 43rpx;
	font-weight: 700;
}

.auth-intro__subtitle {
	display: block;
	max-width: 560rpx;
	margin: 15rpx 0 55rpx;
	color: rgba(255, 255, 255, 0.68);
	font-size: 24rpx;
	line-height: 1.7;
}
</style>
