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
export default {
	name: 'HomeHeader',
	data() {
		return {
			topOffset: 0,
			rightInset: 0
		}
	},
	created() {
		const systemInfo = uni.getSystemInfoSync()
		let top = (systemInfo.statusBarHeight || 20) + 4
		let rightInset = 0
		try {
			const menuRect = uni.getMenuButtonBoundingClientRect()
			if (menuRect && menuRect.bottom) {
				top = menuRect.top
				// 页面左右已有 28rpx(约14px) 内边距，再让出胶囊宽度 + 12px 间隙
				rightInset = Math.max(0, systemInfo.windowWidth - menuRect.left - 14 + 12)
			}
		} catch (e) {}
		this.topOffset = top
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
	color: #13251d;
	font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
	font-size: 30rpx;
	font-weight: 800;
	letter-spacing: 1rpx;
}

.home-header__tagline {
	margin-top: 2rpx;
	color: #6f7f77;
	font-size: 19rpx;
}

.home-header__privacy {
	display: flex;
	height: 48rpx;
	padding: 0 18rpx;
	align-items: center;
	color: #315e4d;
	font-size: 20rpx;
	font-weight: 700;
	white-space: nowrap;
}
</style>
