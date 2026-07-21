<template>
	<view class="map-unavailable" aria-role="status">
		<view class="map-unavailable__visual" aria-hidden="true">
			<image class="map-unavailable__image" src="/static/birdora/home-migration-map.jpg" mode="aspectFill" />
			<view class="map-unavailable__shade"></view>
			<text class="map-unavailable__visual-label">路线数据未接入</text>
		</view>
		<text class="map-unavailable__kicker">MIGRATION MAP</text>
		<text class="map-unavailable__title">迁徙地图暂未接入</text>
		<text class="map-unavailable__description">当前版本不展示模拟路线、实时位置或虚构统计。待可靠数据源与地图能力完成验证后再开放。</text>
		<text class="map-unavailable__badge">敬请期待</text>
	</view>
</template>

<script>
export default {
	name: 'MapUnavailable'
}
</script>

<style scoped>
.map-unavailable {
	display: flex;
	min-height: 66vh;
	padding: 48rpx 34rpx 80rpx;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	text-align: center;
}

.map-unavailable__visual {
	position: relative;
	width: 100%;
	max-width: 620rpx;
	height: 280rpx;
	overflow: hidden;
	border-radius: 24rpx;
	box-shadow: 0 18rpx 46rpx rgba(28, 56, 44, 0.1);
}

.map-unavailable__image,
.map-unavailable__shade {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.map-unavailable__image {
	filter: saturate(0.55);
}

.map-unavailable__shade {
	background: linear-gradient(180deg, rgba(20, 50, 38, 0.16), rgba(14, 39, 29, 0.7));
}

.map-unavailable__visual-label {
	position: absolute;
	right: 24rpx;
	bottom: 22rpx;
	left: 24rpx;
	color: #ffffff;
	font-size: 24rpx;
	font-weight: 700;
}

.map-unavailable__kicker {
	margin-top: 42rpx;
	color: #6f8f7d;
	font-size: 18rpx;
	font-weight: 800;
	letter-spacing: 3rpx;
}

.map-unavailable__title {
	margin-top: 12rpx;
	color: #17352a;
	font-size: 36rpx;
	font-weight: 800;
}

.map-unavailable__description {
	max-width: 560rpx;
	margin-top: 20rpx;
	color: #71827a;
	font-size: 23rpx;
	line-height: 1.65;
}

.map-unavailable__badge {
	margin-top: 28rpx;
	padding: 10rpx 22rpx;
	border-radius: 18rpx;
	background: #e2ecde;
	color: #315e4d;
	font-size: 21rpx;
	font-weight: 700;
}
</style>
