<template>
	<view class="unpaired-hero">
		<image class="unpaired-hero__image" src="/static/birdora/glasses.jpg" mode="aspectFit" />
	</view>
</template>

<script>
export default {
	name: 'UnpairedDeviceHero'
}
</script>

<style scoped>
.unpaired-hero {
	display: flex;
	height: 600rpx;
	margin-top: 45rpx;
	align-items: center;
	justify-content: center;
	border-radius: 28rpx;
	background: #ffffff;
}

.unpaired-hero__image {
	width: 90%;
	height: 420rpx;
}
</style>
