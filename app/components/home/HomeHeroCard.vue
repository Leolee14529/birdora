<template>
	<view class="hero-card glass-float">
		<image class="hero-card__image" src="/static/birdora/home-hero-egret.jpg" mode="widthFix" />
		<view class="hero-card__shade"></view>
		<view class="hero-card__content">
			<text class="hero-card__eyebrow">BIRDORA FIELD NOTES</text>
			<text class="hero-card__title">看见、识别、记住\n每一次相遇</text>
		</view>
		<button class="hero-card__action glass-pill" hover-class="hero-card__action--pressed" aria-label="开始识鸟" @click="$emit('select')">开始识鸟</button>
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
	margin-top: var(--bd-space-4, 32rpx);
	overflow: hidden;
	border-radius: 26rpx;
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
	position: absolute;
	inset: 0;
	display: flex;
	height: 100%;
	padding: 38rpx 42rpx 34rpx;
	flex-direction: column;
	align-items: flex-start;
	justify-content: flex-end;
	color: #ffffff;
}

.hero-card__eyebrow {
	color: #ffffff;
	font-size: 20rpx;
	font-weight: 700;
	letter-spacing: 3rpx;
	line-height: 1.2;
	opacity: 0.78;
	text-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.35);
}

.hero-card__title {
	max-width: 370rpx;
	margin: 12rpx 0 0;
	font-size: 40rpx;
	font-weight: 700;
	line-height: 1.18;
	text-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.4);
}

.hero-card__action {
	position: absolute;
	right: 30rpx;
	bottom: 28rpx;
	z-index: 2;
	display: flex;
	min-width: 170rpx;
	height: 88rpx;
	padding: 0 28rpx;
	align-items: center;
	justify-content: center;
	background: rgba(255, 255, 255, 0.84);
	color: #244e3e;
	font-size: 24rpx;
	font-weight: 800;
}

.hero-card__action--pressed {
	opacity: 0.88;
	transform: scale(0.97);
}
</style>
