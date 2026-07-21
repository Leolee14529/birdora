<template>
	<view class="device-card glass-card" hover-class="glass-pressed" :hover-stay-time="120" @click="$emit('select')">
		<image class="device-card__image" :src="image" mode="aspectFit" />
		<view class="device-card__footer">
			<text>{{ name }}</text>
			<image class="device-card__arrow" src="/static/birdora/profile/caret-right.svg" mode="aspectFit" aria-hidden="true" />
		</view>
	</view>
</template>

<script>
export default {
	name: 'DeviceProductCard',
	props: {
		image: { type: String, required: true },
		name: { type: String, required: true }
	},
	emits: ['select']
}
</script>

<style scoped>
.device-card {
	margin-bottom: 52rpx;
	overflow: hidden;
}

.device-card__image {
	width: 100%;
	height: 298rpx;
}

.device-card__footer {
	display: flex;
	height: 104rpx;
	align-items: center;
	justify-content: space-between;
	padding: 0 34rpx;
	font-size: 34rpx;
	font-weight: 750;
}

.device-card__arrow {
	width: 28rpx;
	height: 28rpx;
}
</style>
