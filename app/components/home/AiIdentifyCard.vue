<template>
	<view class="ai-card" hover-class="ai-card--pressed" :hover-stay-time="100" @click="$emit('select')">
		<image class="ai-card__image" src="/static/birdora/home-kingfisher.jpg" mode="widthFix" />
		<view class="ai-card__shade"></view>
		<view class="ai-card__glass-light ai-card__glass-light--one"></view>
		<view class="ai-card__glass-light ai-card__glass-light--two"></view>
		<view class="ai-card__content">
			<view class="ai-card__badge"><text>AI</text></view>
			<text class="ai-card__title">从照片认识鸟类</text>
			<text class="ai-card__desc">拍照或从相册选择，获得三个鸟种候选结果</text>
			<view class="ai-card__action glass-pill">
				<text>开始识别</text>
				<image class="ai-card__arrow" src="/static/birdora/profile/caret-right.svg" mode="aspectFit" aria-hidden="true" />
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'AiIdentifyCard',
	emits: ['select']
}
</script>

<style scoped>
.ai-card {
	position: relative;
	width: 100%;
	height: 460rpx;
	overflow: hidden;
	border-radius: 30rpx;
	background: #244e3e;
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.54) inset,
		0 28rpx 54rpx rgba(15, 42, 31, 0.28);
	transition: opacity 160ms ease, transform 160ms ease;
}

.ai-card--pressed {
	opacity: 0.9;
	transform: scale(0.985);
}

.ai-card__shade {
	position: absolute;
	top: 0;
	right: 0;
	bottom: 0;
	left: 0;
	width: 100%;
	height: 100%;
}

.ai-card__image {
	position: absolute;
	top: -88rpx;
	left: 0;
	width: 100%;
}

.ai-card__shade {
	background:
		linear-gradient(90deg, rgba(13, 32, 25, 0.82) 0%, rgba(13, 32, 25, 0.54) 48%, rgba(13, 32, 25, 0.08) 100%),
		linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, transparent 42%, rgba(15, 42, 31, 0.3) 100%);
}

.ai-card__glass-light {
	position: absolute;
	border-radius: 999rpx;
	background: rgba(255, 255, 255, 0.16);
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.2) inset;
}

.ai-card__glass-light--one {
	top: -72rpx;
	right: -30rpx;
	width: 270rpx;
	height: 270rpx;
}

.ai-card__glass-light--two {
	right: 166rpx;
	bottom: -132rpx;
	width: 260rpx;
	height: 260rpx;
	background: rgba(227, 191, 105, 0.18);
}

.ai-card__content {
	position: absolute;
	top: 0;
	bottom: 0;
	left: 0;
	z-index: 2;
	display: flex;
	width: 480rpx;
	padding: 38rpx 40rpx;
	flex-direction: column;
	align-items: flex-start;
	justify-content: center;
	color: #ffffff;
}

.ai-card__badge {
	display: flex;
	min-width: 68rpx;
	height: 42rpx;
	padding: 0 16rpx;
	align-items: center;
	justify-content: center;
	border-radius: 999rpx;
	background: rgba(255, 255, 255, 0.82);
	color: #244e3e;
	font-size: 22rpx;
	font-weight: 800;
}

.ai-card__title {
	margin-top: 18rpx;
	color: #ffffff;
	font-size: 36rpx;
	font-weight: 800;
	line-height: 1.12;
}

.ai-card__desc {
	width: 360rpx;
	margin-top: 10rpx;
	color: rgba(255, 255, 255, 0.84);
	font-size: 23rpx;
	line-height: 1.45;
}

.ai-card__action {
	display: flex;
	min-width: 166rpx;
	height: 50rpx;
	margin-top: 20rpx;
	padding: 0 18rpx;
	align-items: center;
	justify-content: center;
	color: #173d30;
	font-size: 24rpx;
	font-weight: 800;
}

.ai-card__arrow {
	width: 24rpx;
	height: 24rpx;
	margin-left: 10rpx;
}
</style>
