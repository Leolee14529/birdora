<template>
	<view class="migration-stats">
		<view v-for="item in insights" :key="item.label" class="migration-stats__item">
			<text class="migration-stats__value">{{ item.value }}</text>
			<text class="migration-stats__label">{{ item.label }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'MigrationStats',
	props: {
		insights: { type: Array, default: () => [] }
	}
}
</script>

<style scoped>
.migration-stats {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 14rpx;
	margin-top: 22rpx;
}

.migration-stats__item {
	display: flex;
	min-height: 124rpx;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	border-radius: 22rpx;
	background: #ffffff;
	box-shadow: 0 12rpx 30rpx rgba(34, 69, 55, 0.05);
}

.migration-stats__value {
	color: #183329;
	font-size: 38rpx;
	font-weight: 760;
}

.migration-stats__label {
	margin-top: 8rpx;
	color: #83918b;
	font-size: 21rpx;
}
</style>
