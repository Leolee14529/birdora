<template>
	<view class="home-header" :style="{ paddingTop: topOffset + 'px', paddingRight: rightInset + 'px' }">
		<image class="home-header__bird" src="/static/birdora/ui-bird-logo.png" mode="aspectFit" />
		<view class="home-header__identity">
			<text class="home-header__name">Birdora</text>
			<text class="home-header__tagline">私人观鸟助手</text>
		</view>
		<view class="home-header__privacy glass-pill">仅自己可见</view>
	</view>
</template>

<script>
import { getHeaderInsets } from '@/common/layout.js'

export default {
	name: 'HomeHeader',
	data() {
		return {
			topOffset: 0,
			rightInset: 0
		}
	},
	created() {
		const { topOffset, rightInset } = getHeaderInsets()
		this.topOffset = topOffset
		this.rightInset = rightInset
	}
}
</script>

<style scoped>
.home-header {
	display: flex;
	align-items: center;
}

.home-header__bird {
	width: 54rpx;
	height: 54rpx;
}

.home-header__identity {
	display: flex;
	margin-left: 14rpx;
	flex: 1;
	flex-direction: column;
}

.home-header__name {
	color: var(--bd-text-strong, #13251d);
	font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
	font-size: 30rpx;
	font-weight: 800;
	letter-spacing: 1rpx;
}

.home-header__tagline {
	margin-top: 2rpx;
	color: #6f7f77;
	font-size: 22rpx;
}

.home-header__privacy {
	display: flex;
	height: 48rpx;
	padding: 0 18rpx;
	align-items: center;
	color: var(--bd-brand-700, #315e4d);
	font-size: 22rpx;
	font-weight: 700;
	white-space: nowrap;
}
</style>
