<template>
	<view class="summary-card">
		<image class="summary-badge" :src="badge" mode="aspectFit" />
		<view class="summary-metric">
			<text class="metric-value">{{ score }}</text>
			<text class="metric-label">成就积分</text>
		</view>
		<view class="summary-divider"></view>
		<view class="summary-metric summary-metric-right">
			<text class="metric-value">{{ total }}</text>
			<text class="metric-label">获得成就</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'AchievementSummary',
	props: {
		badge: { type: String, default: '' },
		score: { type: [String, Number], default: '' },
		total: { type: [String, Number], default: '' }
	}
}
</script>

<style scoped>
.summary-card {
	width: 100%;
	min-height: 212rpx;
	display: grid;
	grid-template-columns: 180rpx 1fr 2rpx 1fr;
	align-items: center;
	column-gap: 26rpx;
	padding: 32rpx 32rpx 32rpx 26rpx;
	border-radius: 28rpx;
	background: linear-gradient(135deg, #37a36e 0%, #208455 100%);
	box-shadow: 0 18rpx 48rpx rgba(22, 97, 66, 0.18);
}

.summary-badge {
	width: 172rpx;
	height: 172rpx;
}

.summary-metric {
	min-width: 0;
	color: #ffffff;
}

.summary-metric-right {
	text-align: center;
}

.metric-value {
	display: block;
	font-size: 64rpx;
	font-weight: 700;
	line-height: 1;
}

.metric-label {
	display: block;
	margin-top: 22rpx;
	font-size: 30rpx;
	line-height: 1.1;
	opacity: 0.98;
}

.summary-divider {
	width: 2rpx;
	height: 104rpx;
	background: rgba(255, 255, 255, 0.18);
}
</style>
