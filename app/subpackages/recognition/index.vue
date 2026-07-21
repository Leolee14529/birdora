<template>
	<view class="legacy-recognition">正在打开识鸟页…</view>
</template>

<script>
import { ROUTES, switchPrimary } from '@/common/routes.js'

export default {
	onLoad() {
		switchPrimary(ROUTES.RECOGNITION).catch(() => {
			uni.reLaunch({ url: ROUTES.RECOGNITION })
		})
	}
}
</script>

<style scoped>
.legacy-recognition {
	display: flex;
	min-height: 100vh;
	align-items: center;
	justify-content: center;
	background: #dce8df;
	color: #52655b;
	font-size: 24rpx;
}
</style>
