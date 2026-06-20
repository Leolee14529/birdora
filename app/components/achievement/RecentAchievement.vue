<template>
	<view class="recent-card">
		<image class="recent-badge" :src="item.badge" mode="aspectFit" />
		<view class="recent-copy">
			<text class="recent-title">{{ item.title }}</text>
			<text class="recent-desc">{{ item.desc }}</text>
			<text class="recent-date">{{ item.date }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'RecentAchievement',
	props: {
		item: { type: Object, default: () => ({}) }
	}
}
</script>

<style scoped>
.recent-card {
	width: 100%;
	display: grid;
	grid-template-columns: 136rpx 1fr;
	align-items: center;
	column-gap: 24rpx;
	padding: 30rpx 30rpx 28rpx;
	border-radius: 24rpx;
	background: #ffffff;
	box-shadow: 0 10rpx 32rpx rgba(23, 36, 42, 0.06);
}

.recent-badge {
	width: 118rpx;
	height: 118rpx;
}

.recent-copy {
	min-width: 0;
}

.recent-title {
	display: block;
	color: #0a0a0a;
	font-size: 34rpx;
	font-weight: 700;
	line-height: 1.15;
}

.recent-desc,
.recent-date {
	display: block;
	color: #666b70;
	font-size: 28rpx;
	line-height: 1.3;
}

.recent-desc {
	margin-top: 16rpx;
}

.recent-date {
	margin-top: 18rpx;
}
</style>
