<template>
	<view class="welcome-brand">
		<view class="welcome-brand__line">
			<text class="welcome-brand__mark">B</text>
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
	padding: calc(var(--status-bar-height) + 86rpx) 2rpx 0;
	flex-direction: column;
	align-items: flex-start;
}

.welcome-brand__line {
	display: flex;
	align-items: center;
	gap: 18rpx;
}

.welcome-brand__mark {
	display: flex;
	width: 58rpx;
	height: 58rpx;
	flex: 0 0 auto;
	align-items: center;
	justify-content: center;
	border: 1rpx solid rgba(209, 250, 229, 0.38);
	border-radius: 50%;
	background: rgba(52, 211, 153, 0.14);
	box-shadow: 0 0 42rpx rgba(52, 211, 153, 0.22);
	color: #d1fae5;
	font-size: 32rpx;
	font-weight: 700;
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
