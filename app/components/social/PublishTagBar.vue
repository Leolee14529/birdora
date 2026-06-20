<template>
	<view class="tag-bar">
		<text class="tag-bar__tag"># 话题</text>
		<text class="tag-bar__tag">⌖ 位置</text>
		<text class="tag-bar__tag">@ 好友</text>
	</view>
</template>

<script>
export default {
	name: 'PublishTagBar'
}
</script>

<style scoped>
.tag-bar {
	display: flex;
	gap: 24rpx;
	padding: 36rpx 0 40rpx;
}

.tag-bar__tag {
	padding: 18rpx 36rpx;
	border-radius: 44rpx;
	background: #eef0ef;
	color: #1f2723;
	font-size: 26rpx;
}
</style>
