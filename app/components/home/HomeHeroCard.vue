<template>
	<view class="hero-card glass-float" hover-class="hero-card--pressed" @click="$emit('select')">
		<image class="hero-card__image" src="/static/birdora/home-hero-egret.jpg" mode="widthFix" />
		<view class="hero-card__shade"></view>
		<view class="hero-card__content">
			<text class="hero-card__eyebrow">BIRDORA FIELD NOTES</text>
			<text class="hero-card__title">看见、识别、记住\n每一次相遇</text>
			<view class="hero-card__action glass-pill">开始识鸟</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'HomeHeroCard',
	emits: ['select']
}
</script>

<style scoped>
.hero-card {
	position: relative;
	height: 352rpx;
	margin-top: 48rpx;
	overflow: hidden;
	border-radius: 26rpx;
}

.hero-card--pressed {
	opacity: 0.94;
}

.hero-card__image {
	position: absolute;
	top: -56rpx;
	left: 0;
	width: 100%;
}

.hero-card__shade {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	background: linear-gradient(90deg, rgba(12, 33, 25, 0.88), rgba(15, 42, 31, 0.08));
}

.hero-card__content {
	position: relative;
	display: flex;
	height: 100%;
	padding: 38rpx 42rpx;
	flex-direction: column;
	align-items: flex-start;
	justify-content: center;
	color: #ffffff;
}

.hero-card__eyebrow {
	color: #ffffff;
	font-size: 19rpx;
	font-weight: 700;
	letter-spacing: 3rpx;
	opacity: 0.78;
	text-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.35);
}

.hero-card__title {
	margin: 16rpx 0 0;
	font-size: 42rpx;
	font-weight: 700;
	line-height: 1.25;
	text-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.4);
}

.hero-card__action {
	display: flex;
	height: 54rpx;
	margin-top: 22rpx;
	padding: 0 24rpx;
	align-items: center;
	background: rgba(255, 255, 255, 0.84);
	color: #244e3e;
	font-size: 23rpx;
	font-weight: 800;
}
</style>
