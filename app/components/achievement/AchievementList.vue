<template>
	<view class="achievement-list">
		<view v-for="item in items" :key="item.title" class="achievement-row">
			<image class="achievement-badge" :src="item.badge" mode="aspectFit" />
			<view class="achievement-copy">
				<text class="achievement-title">{{ item.title }}</text>
				<text class="achievement-desc">{{ item.desc }}</text>
			</view>
			<text class="achievement-progress">{{ item.progress }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'AchievementList',
	props: {
		items: { type: Array, default: () => [] }
	}
}
</script>

<style scoped>
.achievement-list {
	width: 100%;
	overflow: hidden;
	border-radius: 24rpx;
	background: #ffffff;
	box-shadow: 0 10rpx 32rpx rgba(23, 36, 42, 0.06);
}

.achievement-row {
	width: 100%;
	display: grid;
	grid-template-columns: 112rpx 1fr auto;
	align-items: center;
	column-gap: 24rpx;
	padding: 28rpx 30rpx;
}

.achievement-row + .achievement-row {
	border-top: 1rpx solid #eceff1;
}

.achievement-badge {
	width: 92rpx;
	height: 92rpx;
}

.achievement-copy {
	min-width: 0;
}

.achievement-title {
	display: block;
	color: #0a0a0a;
	font-size: 34rpx;
	font-weight: 700;
	line-height: 1.14;
}

.achievement-desc {
	display: block;
	margin-top: 16rpx;
	color: #676d72;
	font-size: 28rpx;
	line-height: 1.25;
}

.achievement-progress {
	color: #14804d;
	font-size: 36rpx;
	font-weight: 600;
	line-height: 1;
}
</style>
