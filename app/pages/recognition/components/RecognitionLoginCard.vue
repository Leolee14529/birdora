<template>
	<view class="recognition-login-card glass-card">
		<text class="recognition-login-card__title">登录后开始识鸟</text>
		<text class="recognition-login-card__desc">识别图片和确认结果会关联到你的私人观鸟日记，不会公开展示。</text>
		<button class="primary-button" @click="$emit('login')">微信登录</button>
	</view>
</template>

<script>
export default {
	name: 'RecognitionLoginCard',
	emits: ['login']
}
</script>

<style scoped>
.recognition-login-card {
	display: flex;
	margin-top: 22rpx;
	padding: 38rpx;
	align-items: flex-start;
	flex-direction: column;
}

.recognition-login-card__title {
	color: #17352a;
	font-size: 31rpx;
	font-weight: 850;
}

.recognition-login-card__desc {
	margin: 14rpx 0 28rpx;
	color: #71827a;
	font-size: 23rpx;
	line-height: 1.6;
}
</style>
