<template>
	<view class="welcome-brand">
		<view class="welcome-brand__line">
			<text class="welcome-brand__bird">⌁</text>
			<text class="welcome-brand__name">Birdora</text>
		</view>
		<text class="welcome-brand__cn">智能观鸟系统</text>
		<view class="welcome-brand__rule"></view>
		<text class="welcome-brand__slogan">探索自然 · 记录美好</text>
		<text class="welcome-brand__slogan-en">Explore Nature</text>
		<text class="welcome-brand__slogan-en">Record Beauty</text>
	</view>
</template>

<script>
export default {
	name: 'WelcomeBrand'
}
</script>

<style scoped>
.welcome-brand {
	position: relative;
	z-index: 1;
	display: flex;
	padding: calc(var(--status-bar-height) + 70rpx) 56rpx 0;
	flex-direction: column;
	align-items: flex-start;
}

.welcome-brand__line {
	display: flex;
	align-items: center;
	gap: 18rpx;
}

.welcome-brand__bird {
	font-size: 62rpx;
	font-weight: 700;
	transform: rotate(-18deg);
}

.welcome-brand__name {
	font-size: 53rpx;
	font-weight: 500;
	letter-spacing: 2rpx;
}

.welcome-brand__cn {
	margin-top: 12rpx;
	font-size: 30rpx;
	letter-spacing: 7rpx;
}

.welcome-brand__rule {
	width: 50rpx;
	height: 2rpx;
	margin: 38rpx 0;
	background: rgba(255, 255, 255, 0.7);
}

.welcome-brand__slogan {
	margin-bottom: 18rpx;
	font-size: 28rpx;
	letter-spacing: 4rpx;
}

.welcome-brand__slogan-en {
	color: rgba(255, 255, 255, 0.56);
	font-size: 23rpx;
	line-height: 1.7;
}
</style>
