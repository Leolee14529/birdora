<template>
	<view class="home-header" :style="{ paddingTop: topOffset + 'px' }">
		<image class="home-header__bird" src="/static/birdora/ui-bird-logo.png" mode="aspectFit" />
		<view class="home-header__tabs">
			<text
				class="home-header__tab"
				:class="{ 'home-header__tab--active': active === 'recommend' }"
				@click="openRecommend"
			>精选</text>
			<text
				class="home-header__tab"
				:class="{ 'home-header__tab--active': active === 'discover' }"
				@click="openDiscover"
			>发现</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'HomeHeader',
	props: {
		active: { type: String, default: 'discover' }
	},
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
	},
	methods: {
		openRecommend() {
			if (this.active === 'recommend') return
			uni.navigateTo({ url: '/pages/recommend/index' })
		},
		openDiscover() {
			if (this.active === 'discover') return
			uni.redirectTo({ url: '/pages/home/index' })
		}
	}
}
</script>

<style scoped>
.home-header {
	display: grid;
	grid-template-columns: 1fr auto 1fr;
	align-items: center;
}

.home-header__bird {
	width: 54rpx;
	height: 54rpx;
}

.home-header__tabs {
	display: flex;
	align-items: center;
	gap: 36rpx;
}

.home-header__tab {
	color: #8a9690;
	font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
	font-size: 30rpx;
	font-weight: 400;
}

.home-header__tab--active {
	color: #111a16;
	font-weight: 700;
}
</style>
