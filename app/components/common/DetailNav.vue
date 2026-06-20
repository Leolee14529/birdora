<template>
	<view class="detail-nav">
		<view class="icon-button icon-button-left" @click="goBack">
			<view class="back-arrow"></view>
		</view>
		<text class="nav-title">{{ title }}</text>
	</view>
</template>

<script>
export default {
	name: 'DetailNav',
	props: {
		title: { type: String, default: '' }
	},
	methods: {
		goBack() {
			const pages = getCurrentPages()
			if (pages.length <= 1) {
				uni.redirectTo({ url: '/pages/home/index' })
				return
			}
			uni.navigateBack()
		}
	}
}
</script>

<style scoped>
.detail-nav {
	position: relative;
	height: 122rpx;
}

.icon-button {
	position: absolute;
	top: 50%;
	width: 72rpx;
	height: 72rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	transform: translateY(-50%);
}

.icon-button-left {
	left: 18rpx;
}

.back-arrow {
	width: 25rpx;
	height: 25rpx;
	border-left: 5rpx solid #101010;
	border-bottom: 5rpx solid #101010;
	transform: rotate(45deg);
}

.nav-title {
	display: block;
	color: #080808;
	font-size: 35rpx;
	font-weight: 700;
	line-height: 122rpx;
	text-align: center;
}

</style>
