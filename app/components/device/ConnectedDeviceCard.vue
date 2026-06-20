<template>
	<view class="connected-card">
		<view class="connected-card__heading">
			<text>Birdora Glasses</text>
			<image class="connected-card__bluetooth" src="/static/birdora/icon-bluetooth.svg" />
		</view>
		<view class="connected-card__status">
			<text class="connected-card__check">✓</text>
			<text>已连接</text>
		</view>
		<view class="connected-card__battery">
			<image class="connected-card__battery-icon" src="/static/birdora/icon-battery.svg" />
			<text>电量 86%</text>
		</view>
		<image class="connected-card__device" src="/static/birdora/glasses.jpg" mode="aspectFit" />
	</view>
</template>

<script>
export default {
	name: 'ConnectedDeviceCard'
}
</script>

<style scoped>
.connected-card {
	padding: 32rpx;
	border-radius: 26rpx;
	background: #ffffff;
	box-shadow: 0 17rpx 45rpx rgba(28, 56, 44, 0.06);
}

.connected-card__heading {
	display: flex;
	align-items: center;
	justify-content: space-between;
	font-size: 31rpx;
	font-weight: 700;
}

.connected-card__bluetooth {
	width: 34rpx;
	height: 34rpx;
}

.connected-card__status,
.connected-card__battery {
	display: flex;
	align-items: center;
	margin-top: 20rpx;
	color: #68756f;
	font-size: 22rpx;
}

.connected-card__status {
	color: #438c62;
}

.connected-card__check {
	margin-right: 10rpx;
	font-weight: 700;
}

.connected-card__battery-icon {
	width: 36rpx;
	height: 22rpx;
	margin-right: 10rpx;
}

.connected-card__device {
	width: 100%;
	height: 310rpx;
	margin-top: 20rpx;
}
</style>
