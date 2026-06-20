<template>
	<view class="empty-state glass-card">
		<text class="empty-state__title">{{ title }}</text>
		<text class="empty-state__text">{{ text }}</text>
	</view>
</template>

<script>
export default {
	name: 'EmptyState',
	props: {
		title: { type: String, default: '暂无推荐内容' },
		text: { type: String, default: '稍后再来看看新的观鸟笔记。' }
	}
}
</script>

<style scoped>
.empty-state {
	display: flex;
	padding: 42rpx 34rpx;
	flex-direction: column;
	align-items: center;
	gap: 12rpx;
	text-align: center;
}

.empty-state__title {
	color: #17231e;
	font-size: 30rpx;
	font-weight: 800;
}

.empty-state__text {
	color: #7d8a84;
	font-size: 25rpx;
	line-height: 1.5;
}
</style>
