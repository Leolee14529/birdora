<template>
	<view class="publish-footer">
		<button class="publish-footer__visibility">公开</button>
		<button class="publish-footer__submit" :disabled="disabled || loading" @click="$emit('publish')">{{ loading ? '发布中' : '发布' }}</button>
	</view>
</template>

<script>
export default {
	name: 'PublishFooter',
	props: {
		disabled: { type: Boolean, default: false },
		loading: { type: Boolean, default: false }
	},
	emits: ['publish']
}
</script>

<style scoped>
.publish-footer {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 22rpx;
	padding-top: 28rpx;
}

.publish-footer__visibility,
.publish-footer__submit {
	padding: 24rpx 48rpx;
	border-radius: 48rpx;
	font-size: 28rpx;
}

.publish-footer__visibility {
	border: 1rpx solid #e6eae7;
	background: #ffffff;
	color: #1f2723;
}

.publish-footer__submit {
	min-width: 230rpx;
	background: #2c6e54;
	color: #ffffff;
}

.publish-footer__submit[disabled] {
	background: #2c6e54;
	color: #ffffff;
	opacity: 0.45;
}
</style>
