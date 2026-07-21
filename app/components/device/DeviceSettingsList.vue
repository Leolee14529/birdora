<template>
	<view class="device-settings">
		<view v-for="item in settings" :key="item.label" class="device-settings__row">
			<image class="device-settings__icon" :src="item.icon" mode="aspectFit" aria-hidden="true" />
			<text class="device-settings__label">{{ item.label }}</text>
			<text class="device-settings__value">{{ item.value }}</text>
			<image class="device-settings__caret" src="/static/birdora/profile/caret-right.svg" mode="aspectFit" aria-hidden="true" />
		</view>
	</view>
</template>

<script>
export default {
	name: 'DeviceSettingsList',
	props: {
		settings: { type: Array, default: () => [] }
	}
}
</script>

<style scoped>
.device-settings {
	margin-top: 30rpx;
}

.device-settings__row {
	display: flex;
	height: 98rpx;
	align-items: center;
	border-bottom: 1rpx solid #e7eae8;
}

.device-settings__icon {
	width: 32rpx;
	height: 32rpx;
	margin-right: 23rpx;
	flex: 0 0 32rpx;
}

.device-settings__label {
	flex: 1;
	font-size: 25rpx;
}

.device-settings__value {
	margin-right: 18rpx;
	color: #8b9490;
	font-size: 23rpx;
}

.device-settings__caret {
	width: 26rpx;
	height: 26rpx;
	flex: 0 0 26rpx;
}
</style>
