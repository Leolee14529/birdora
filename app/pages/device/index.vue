<template>
	<view class="page-shell page-shell--with-dock device-page">
		<PageTitle title="添加设备" subtitle="选择你的观鸟设备" />
		<view class="device-page__list">
			<DeviceProductCard
				v-for="device in devices"
				:key="device.name"
				:name="device.name"
				:image="device.image"
				@select="openDevice"
			/>
		</view>
		<BottomNav active="device" />
	</view>
</template>

<script>
import BottomNav from '@/components/common/BottomNav.vue'
import PageTitle from '@/components/common/PageTitle.vue'
import DeviceProductCard from '@/components/device/DeviceProductCard.vue'

export default {
	components: { BottomNav, DeviceProductCard, PageTitle },
	data() {
		return {
			devices: [
				{ name: 'Birdora Glasses', image: '/static/birdora/device-glasses-front.png' }
			]
		}
	},
	methods: {
		openDevice() {
			uni.navigateTo({ url: '/subpackages/device/unpaired/index' })
		}
	}
}
</script>

<style scoped>
.device-page {
	padding-top: 144rpx;
}

.device-page__list {
	margin-top: 72rpx;
}
</style>
