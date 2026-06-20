<template>
	<view class="route-list">
		<view v-for="route in routes" :key="route.id" class="route-card">
			<view class="route-card__marker" :style="{ background: route.color }"></view>
			<view class="route-card__body">
				<view class="route-card__top">
					<text class="route-card__name">{{ route.name }}</text>
					<text class="route-card__status">{{ route.status }}</text>
				</view>
				<text class="route-card__meta">{{ route.species }} · {{ route.distance }} · {{ route.records }} 条记录</text>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'MigrationRouteList',
	props: {
		routes: { type: Array, default: () => [] }
	}
}
</script>

<style scoped>
.route-list {
	margin-top: 18rpx;
}

.route-card {
	display: flex;
	min-height: 112rpx;
	align-items: center;
	gap: 18rpx;
	margin-bottom: 14rpx;
	padding: 22rpx;
	border-radius: 22rpx;
	background: #ffffff;
	box-shadow: 0 10rpx 28rpx rgba(34, 69, 55, 0.05);
}

.route-card__marker {
	width: 16rpx;
	height: 64rpx;
	flex-shrink: 0;
	border-radius: 999rpx;
}

.route-card__body {
	min-width: 0;
	flex: 1;
}

.route-card__top {
	display: flex;
	align-items: center;
	gap: 14rpx;
}

.route-card__name {
	min-width: 0;
	flex: 1;
	color: #172b23;
	font-size: 27rpx;
	font-weight: 700;
}

.route-card__status {
	flex-shrink: 0;
	padding: 7rpx 14rpx;
	border-radius: 18rpx;
	background: #eef6f1;
	color: #2f7a58;
	font-size: 19rpx;
}

.route-card__meta {
	display: block;
	margin-top: 12rpx;
	color: #7f8e87;
	font-size: 22rpx;
}
</style>
