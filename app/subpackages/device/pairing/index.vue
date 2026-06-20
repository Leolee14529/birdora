<template>
	<view class="page-shell pairing-page">
		<AppHeader title="" />
		<PageTitle title="设备配对中" subtitle="请将设备靠近手机" />
		<PairingVisual />
		<text class="pairing-page__status">正在搜索设备…</text>
		<button class="pairing-page__demo" @click="complete">模拟发现设备</button>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import PageTitle from '@/components/common/PageTitle.vue'
import PairingVisual from '@/components/device/PairingVisual.vue'

export default {
	components: { AppHeader, PageTitle, PairingVisual },
	onLoad() {
		this.timer = setTimeout(() => this.complete(), 1800)
	},
	onUnload() {
		clearTimeout(this.timer)
	},
	methods: {
		complete() {
			clearTimeout(this.timer)
			uni.redirectTo({ url: '/subpackages/device/connected/index' })
		}
	}
}
</script>

<style scoped>
.pairing-page__status {
	display: block;
	margin-top: 180rpx;
	text-align: center;
	font-size: 26rpx;
	font-weight: 650;
}

.pairing-page__demo {
	margin: 38rpx auto;
	color: #71817a;
	font-size: 20rpx;
}
</style>
