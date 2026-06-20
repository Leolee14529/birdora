<template>
	<view class="page-shell connected-page">
		<AppHeader title="" />
		<PageTitle title="设备已连接" />
		<view class="connected-page__body">
			<ConnectedDeviceCard />
			<DeviceSettingsList :settings="settings" />
		</view>
		<button class="connected-page__disconnect" @click="disconnect">断开连接</button>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import PageTitle from '@/components/common/PageTitle.vue'
import ConnectedDeviceCard from '@/components/device/ConnectedDeviceCard.vue'
import DeviceSettingsList from '@/components/device/DeviceSettingsList.vue'

export default {
	components: { AppHeader, ConnectedDeviceCard, DeviceSettingsList, PageTitle },
	data() {
		return {
			settings: [
				{ icon: '▤', label: '固件版本', value: 'V2.0.5' },
				{ icon: '▱', label: '存储空间', value: '32.4 GB / 64 GB' },
				{ icon: '⇧', label: '检查更新', value: '已是最新版本' }
			]
		}
	},
	methods: {
		disconnect() {
			uni.showModal({
				title: '断开设备',
				content: '确定断开 Birdora Glasses 吗？',
				success: ({ confirm }) => {
					if (confirm) uni.redirectTo({ url: '/subpackages/device/unpaired/index' })
				}
			})
		}
	}
}
</script>

<style scoped>
.connected-page__body {
	margin-top: 38rpx;
}

.connected-page__disconnect {
	display: flex;
	height: 88rpx;
	margin-top: 38rpx;
	align-items: center;
	justify-content: center;
	border-radius: 17rpx;
	background: #ffffff;
	box-shadow: 0 8rpx 26rpx rgba(28, 56, 44, 0.04);
	font-size: 26rpx;
	font-weight: 650;
}
</style>
