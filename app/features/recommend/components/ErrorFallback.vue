<template>
	<view v-if="visible" class="error-fallback">
		<text>正在使用本地推荐内容</text>
	</view>
</template>

<script>
export default {
	name: 'ErrorFallback',
	props: {
		visible: { type: Boolean, default: false }
	}
}
</script>

<style scoped>
.error-fallback {
	display: flex;
	margin: 22rpx 0 24rpx;
	padding: 14rpx 20rpx;
	align-items: center;
	justify-content: center;
	border-radius: 999rpx;
	background: rgba(255, 255, 255, 0.78);
	color: #4f6159;
	font-size: 24rpx;
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.82) inset,
		0 8rpx 22rpx rgba(38, 77, 58, 0.08);
}
</style>
