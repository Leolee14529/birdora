<template>
	<view class="hero-card glass-float">
		<image class="hero-card__image" src="/static/birdora/home-hero-egret.jpg" mode="widthFix" />
		<view class="hero-card__shade"></view>
		<view class="hero-card__content">
			<view class="hero-card__eyebrow glass-pill">
				<text class="hero-card__eyebrow-text">今日推荐观鸟地</text>
			</view>
			<text class="hero-card__title">杭州 · 西溪湿地公园</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'HomeHeroCard'
}
</script>

<style scoped>
.hero-card {
	position: relative;
	height: 352rpx;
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
	background: linear-gradient(90deg, rgba(15, 42, 31, 0.7), rgba(15, 42, 31, 0.04));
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
	display: inline-flex;
	padding: 10rpx 26rpx;
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.1));
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.4) inset,
		0 8rpx 20rpx rgba(15, 42, 31, 0.2);
}

.hero-card__eyebrow-text {
	color: #ffffff;
	font-size: var(--home-badge-size, 22rpx);
	font-weight: var(--home-badge-weight, 800);
	line-height: var(--home-badge-line, 1.2);
	text-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.35);
}

.hero-card__title {
	display: -webkit-box;
	max-width: 100%;
	margin: 16rpx 0 0;
	overflow: hidden;
	font-size: var(--home-hero-title-size, 40rpx);
	font-weight: var(--home-hero-title-weight, 700);
	line-height: var(--home-hero-title-line, 1.25);
	text-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.4);
	word-break: break-word;
	overflow-wrap: anywhere;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
}
</style>
