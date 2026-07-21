<template>
	<view class="record-tabs">
		<text v-for="tab in tabs" :key="tab" class="record-tabs__item" :class="{ active: activeTab === tab }" @click="$emit('change', tab)">{{ tab }}</text>
	</view>
</template>

<script>
export default {
	name: 'RecordTabs',
	props: {
		activeTab: { type: String, default: '' },
		tabs: { type: Array, default: () => [] }
	},
	emits: ['change']
}
</script>

<style scoped>
.record-tabs {
	display: flex;
	height: 76rpx;
	align-items: center;
	justify-content: space-between;
	border-bottom: 1rpx solid #e8ebe9;
	color: #939c98;
	font-size: 22rpx;
}

.record-tabs__item {
	height: 76rpx;
	padding-top: 25rpx;
}

.record-tabs .active {
	border-bottom: 4rpx solid #37735a;
	color: #37735a;
	font-weight: 700;
}
</style>
