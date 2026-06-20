<template>
	<scroll-view class="tabs" scroll-x :show-scrollbar="false">
		<text
			v-for="tab in tabs"
			:key="tab"
			class="tabs__item"
			:class="{ 'tabs__item--active': value === tab }"
			@click="$emit('change', tab)"
		>
			{{ tab }}
		</text>
	</scroll-view>
</template>

<script>
export default {
	name: 'ReviewFilterTabs',
	props: {
		tabs: { type: Array, default: () => [] },
		value: { type: String, default: '' }
	},
	emits: ['change']
}
</script>

<style scoped>
.tabs {
	height: 72rpx;
	margin: 24rpx 0 18rpx;
	white-space: nowrap;
}

.tabs__item {
	display: inline-flex;
	height: 56rpx;
	align-items: center;
	margin-right: 18rpx;
	padding: 0 24rpx;
	border-radius: 28rpx;
	background: #eef3f0;
	color: #71817a;
	font-size: 23rpx;
}

.tabs__item:last-child {
	margin-right: 0;
}

.tabs__item--active {
	background: #2f6b51;
	color: #ffffff;
	font-weight: 700;
}
</style>
