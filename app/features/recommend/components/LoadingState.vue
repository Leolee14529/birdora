<template>
	<view class="loading-state glass-card">
		<view class="loading-state__dot"></view>
		<text>正在加载推荐内容</text>
	</view>
</template>

<script>
export default {
	name: 'LoadingState'
}
</script>

<style scoped>
.loading-state {
	display: flex;
	height: 150rpx;
	align-items: center;
	justify-content: center;
	gap: 14rpx;
	color: #61716a;
	font-size: 26rpx;
}

.loading-state__dot {
	width: 18rpx;
	height: 18rpx;
	border-radius: 50%;
	background: #39745b;
	box-shadow: 28rpx 0 0 rgba(57, 116, 91, 0.45), 56rpx 0 0 rgba(57, 116, 91, 0.2);
}
</style>
