<template>
	<view class="tabs">
		<view
			v-for="item in tabs"
			:key="item.key"
			class="tab"
			:class="{ 'tab-active': activeKey === item.key }"
			@click="$emit('change', item.key)"
		>
			<text>{{ item.label }}</text>
			<view v-if="activeKey === item.key" class="tab-indicator"></view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'AchievementTabs',
	props: {
		tabs: { type: Array, default: () => [] },
		activeKey: { type: String, default: '' }
	},
	emits: ['change']
}
</script>

<style scoped>
.tabs {
	width: 100%;
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
}

.tab {
	position: relative;
	min-width: 88rpx;
	padding-bottom: 18rpx;
	color: #81878c;
	font-size: 31rpx;
	font-weight: 600;
	line-height: 1;
	text-align: center;
}

.tab-active {
	color: #157c4d;
}

.tab-indicator {
	position: absolute;
	left: 50%;
	bottom: 0;
	width: 64rpx;
	height: 8rpx;
	border-radius: 999rpx;
	background: #1c915b;
	transform: translateX(-50%);
}
</style>
