<template>
	<view class="pairing-visual">
		<view class="pairing-visual__glow"></view>
		<image class="pairing-visual__ring" src="/static/birdora/pairing-ring.svg" />
		<image class="pairing-visual__glasses" src="/static/birdora/device-glasses-front.png" mode="aspectFit" />
	</view>
</template>

<script>
export default {
	name: 'PairingVisual'
}
</script>

<style scoped>
.pairing-visual {
	position: relative;
	width: 600rpx;
	height: 600rpx;
	margin: 90rpx auto 0;
}

.pairing-visual__glow {
	position: absolute;
	inset: 30rpx;
	border-radius: 50%;
	background: #ffffff;
	box-shadow: 0 12rpx 56rpx rgba(0, 0, 0, 0.05);
}

.pairing-visual__ring {
	position: absolute;
	inset: 0;
	width: 600rpx;
	height: 600rpx;
}

.pairing-visual__glasses {
	position: absolute;
	top: 50%;
	left: 50%;
	width: 300rpx;
	height: 200rpx;
	transform: translate(-50%, -50%);
}
</style>
