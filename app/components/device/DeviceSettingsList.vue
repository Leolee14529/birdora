<template>
	<view class="device-settings">
		<view v-for="item in settings" :key="item.label" class="device-settings__row">
			<text class="device-settings__icon">{{ item.icon }}</text>
			<text class="device-settings__label">{{ item.label }}</text>
			<text class="device-settings__value">{{ item.value }}</text>
			<text>›</text>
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
	width: 55rpx;
	font-size: 29rpx;
}

.device-settings__label {
	flex: 1;
	font-size: 25rpx;
}

.device-settings__value {
	margin-right: 18rpx;
	color: #8b9490;
	font-size: 21rpx;
}
</style>
