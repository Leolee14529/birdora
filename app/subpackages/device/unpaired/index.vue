<template>
	<view class="page-shell unpaired-page">
		<AppHeader title="" />
		<PageTitle title="未配对" subtitle="未检测到设备，点击进入设备配对" />
		<UnpairedDeviceHero />
		<button class="primary-button unpaired-page__button" @click="pair">去配对</button>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import PageTitle from '@/components/common/PageTitle.vue'
import UnpairedDeviceHero from '@/components/device/UnpairedDeviceHero.vue'

export default {
	components: { AppHeader, PageTitle, UnpairedDeviceHero },
	methods: {
		pair() {
			uni.navigateTo({ url: '/subpackages/device/pairing/index' })
		}
	}
}
</script>

<style scoped>
.unpaired-page__button {
	position: fixed;
	right: 28rpx;
	bottom: calc(36rpx + env(safe-area-inset-bottom));
	left: 28rpx;
	width: auto;
}
</style>
