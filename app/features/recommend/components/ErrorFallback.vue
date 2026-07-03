<template>
	<view v-if="visible" class="error-fallback">
		<text>当前为本地示例内容，仅用于观鸟知识展示</text>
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
	background: rgba(255, 255, 255, 0.62);
	color: #61716a;
	font-size: 24rpx;
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.72) inset;
}
</style>
