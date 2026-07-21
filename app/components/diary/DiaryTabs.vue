<template>
	<view class="diary-tabs glass-pill">
		<text v-for="tab in tabs" :key="tab" class="diary-tabs__item" :class="{ 'diary-tabs__item--active': activeTab === tab }" @click="$emit('change', tab)">{{ tab }}</text>
	</view>
</template>

<script>
export default {
	name: 'DiaryTabs',
	props: {
		activeTab: { type: String, default: '全部' },
		tabs: { type: Array, default: () => ['全部', '已确认', '待确认'] }
	},
	emits: ['change']
}
</script>

<style scoped>
.diary-tabs {
	display: grid;
	height: 74rpx;
	grid-template-columns: repeat(3, 1fr);
	padding: 7rpx;
}

.diary-tabs__item {
	display: flex;
	align-items: center;
	justify-content: center;
	border-radius: 999rpx;
	color: #718078;
	font-size: 23rpx;
	font-weight: 650;
}

.diary-tabs__item--active {
	background: #315e4d;
	box-shadow: 0 8rpx 20rpx rgba(49, 94, 77, 0.22);
	color: #ffffff;
}
</style>
