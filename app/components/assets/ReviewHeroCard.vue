<template>
	<view class="hero-card">
		<image class="hero-card__image" :src="image" mode="aspectFill" />
		<view class="hero-card__shade"></view>
		<view class="hero-card__content">
			<text class="hero-card__eyebrow">BIRDORA REVIEW</text>
			<text class="hero-card__title">复盘管理</text>
			<text class="hero-card__summary">整理观测记录、设备识别和照片素材</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'ReviewHeroCard',
	props: {
		image: { type: String, required: true }
	}
}
</script>

<style scoped>
.hero-card {
	position: relative;
	height: 310rpx;
	overflow: hidden;
	border-radius: 30rpx;
	background: #18362b;
}

.hero-card__image,
.hero-card__shade {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.hero-card__shade {
	background: linear-gradient(90deg, rgba(9, 24, 19, 0.82), rgba(9, 24, 19, 0.16));
}

.hero-card__content {
	position: relative;
	display: flex;
	height: 100%;
	flex-direction: column;
	justify-content: flex-end;
	padding: 38rpx;
	color: #ffffff;
}

.hero-card__eyebrow {
	font-size: 19rpx;
	font-weight: 700;
	letter-spacing: 4rpx;
	opacity: 0.76;
}

.hero-card__title {
	margin-top: 16rpx;
	font-size: 47rpx;
	font-weight: 760;
}

.hero-card__summary {
	margin-top: 14rpx;
	font-size: 24rpx;
	opacity: 0.82;
}
</style>
