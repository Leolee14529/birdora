<template>
	<view class="device-unavailable" aria-role="status">
		<view class="device-unavailable__visual" aria-hidden="true">
			<image class="device-unavailable__image" src="/static/birdora/device-glasses-front.png" mode="aspectFit" />
		</view>
		<text class="device-unavailable__kicker">DEVICE ASSIST</text>
		<text class="device-unavailable__title">设备能力暂未接入</text>
		<text class="device-unavailable__description">当前版本不会搜索、连接或读取 Birdora Glasses。硬件协议和真机验证完成后再开放。</text>
		<text class="device-unavailable__badge">敬请期待</text>
	</view>
</template>

<script>
export default {
	name: 'DeviceUnavailable'
}
</script>

<style scoped>
.device-unavailable {
	display: flex;
	min-height: 66vh;
	padding: 48rpx 34rpx 80rpx;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	text-align: center;
}

.device-unavailable__visual {
	display: flex;
	width: 360rpx;
	height: 250rpx;
	align-items: center;
	justify-content: center;
	border-radius: 28rpx;
	background: linear-gradient(145deg, rgba(255, 255, 255, 0.96), rgba(224, 236, 228, 0.84));
	box-shadow: 0 18rpx 46rpx rgba(28, 56, 44, 0.09);
}

.device-unavailable__image {
	width: 310rpx;
	height: 190rpx;
	opacity: 0.76;
}

.device-unavailable__kicker {
	margin-top: 42rpx;
	color: #6f8f7d;
	font-size: 18rpx;
	font-weight: 800;
	letter-spacing: 3rpx;
}

.device-unavailable__title {
	margin-top: 12rpx;
	color: #17352a;
	font-size: 36rpx;
	font-weight: 800;
}

.device-unavailable__description {
	max-width: 550rpx;
	margin-top: 20rpx;
	color: #71827a;
	font-size: 23rpx;
	line-height: 1.65;
}

.device-unavailable__badge {
	margin-top: 28rpx;
	padding: 10rpx 22rpx;
	border-radius: 18rpx;
	background: #e2ecde;
	color: #315e4d;
	font-size: 21rpx;
	font-weight: 700;
}
</style>
