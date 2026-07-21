<template>
	<view class="stats-grid">
		<view v-for="item in stats" :key="item.label" class="stats-card">
			<text class="stats-card__value">{{ item.value }}</text>
			<text class="stats-card__label">{{ item.label }}</text>
			<text v-if="item.trend" class="stats-card__trend">{{ item.trend }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'ReviewStats',
	props: {
		stats: { type: Array, default: () => [] }
	}
}
</script>

<style scoped>
.stats-grid {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 14rpx;
	margin-top: 22rpx;
}

.stats-card {
	position: relative;
	display: flex;
	min-height: 138rpx;
	flex-direction: column;
	justify-content: center;
	padding: 22rpx;
	border-radius: 22rpx;
	background: #ffffff;
	box-shadow: 0 12rpx 32rpx rgba(34, 69, 55, 0.06);
}

.stats-card__value {
	color: #17382c;
	font-size: 38rpx;
	font-weight: 760;
}

.stats-card__label {
	margin-top: 8rpx;
	color: #84928c;
	font-size: 20rpx;
}

.stats-card__trend {
	position: absolute;
	top: 18rpx;
	right: 18rpx;
	color: #2d8a61;
	font-size: 19rpx;
	font-weight: 700;
}
</style>
