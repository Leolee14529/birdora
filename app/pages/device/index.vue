<template>
	<view class="page-shell device-page">
		<AppHeader title="设备辅助" />
		<DeviceUnavailable />
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import DeviceUnavailable from '@/components/device/DeviceUnavailable.vue'

export default {
	components: { AppHeader, DeviceUnavailable }
}
</script>

<style scoped>
.device-page {
	padding-top: 0;
}
</style>
