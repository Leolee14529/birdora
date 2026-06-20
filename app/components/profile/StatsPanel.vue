<template>
	<view class="stats-panel">
		<text class="panel-title">{{ title }}</text>
		<view class="stats-grid">
			<view v-for="item in stats" :key="item.label" class="stat-item">
				<text class="number">{{ item.value }}</text>
				<text class="caption">{{ item.label }}</text>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'StatsPanel',
	props: {
		title: { type: String, default: '' },
		stats: { type: Array, default: () => [] }
	}
}
</script>

<style scoped>
.stats-panel {
	width: 100%;
	padding: 42rpx 40rpx 48rpx;
	border-radius: 18rpx;
	background: #ffffff;
	box-shadow: 0 12rpx 38rpx rgba(26, 35, 45, 0.07);
}

.panel-title {
	color: #050505;
	font-size: 32rpx;
	font-weight: 800;
	line-height: 1;
}

.stats-grid {
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	margin-top: 60rpx;
}

.stat-item {
	min-width: 0;
	display: flex;
	flex-direction: column;
	align-items: center;
}

.number {
	color: #000000;
	font-size: 42rpx;
	font-weight: 800;
	line-height: 1;
}

.caption {
	margin-top: 24rpx;
	color: #696969;
	font-size: 25rpx;
	line-height: 1;
}
</style>
