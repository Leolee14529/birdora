<template>
	<view class="ai-card" hover-class="ai-card--pressed" :hover-stay-time="100" @click="$emit('select')">
		<image class="ai-card__image" src="/static/birdora/home-kingfisher.jpg" mode="widthFix" />
		<view class="ai-card__shade"></view>
		<view class="ai-card__glass-light ai-card__glass-light--one"></view>
		<view class="ai-card__glass-light ai-card__glass-light--two"></view>
		<view class="ai-card__content">
			<view class="ai-card__badge"><text>AI</text></view>
			<text class="ai-card__title">从照片认识鸟类</text>
			<text class="ai-card__desc">选择相册中的鸟类照片，获得三个候选结果</text>
			<view class="ai-card__action glass-pill">
				<text>开始识别</text>
				<text class="ai-card__arrow">›</text>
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
	font-size: var(--home-badge-size, 22rpx);
	font-weight: var(--home-badge-weight, 800);
	line-height: var(--home-badge-line, 1.2);
}

.ai-card__title {
	display: -webkit-box;
	max-width: 100%;
	margin-top: 18rpx;
	overflow: hidden;
	color: #ffffff;
	font-size: 36rpx;
	font-weight: 800;
	line-height: 1.25;
	word-break: break-word;
	overflow-wrap: anywhere;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
}

.ai-card__desc {
	display: -webkit-box;
	width: 360rpx;
	max-width: 100%;
	margin-top: 10rpx;
	overflow: hidden;
	color: rgba(255, 255, 255, 0.84);
	font-size: 23rpx;
	line-height: var(--home-meta-line, 1.4);
	word-break: break-word;
	overflow-wrap: anywhere;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 3;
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
	margin-left: 10rpx;
	font-size: 34rpx;
	line-height: 1;
}
</style>
