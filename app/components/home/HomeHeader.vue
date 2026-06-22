<template>
	<view class="home-header" :style="{ paddingTop: topOffset + 'px' }">
		<image class="home-header__bird" src="/static/birdora/ui-bird-logo.png" mode="aspectFit" />
		<view class="home-header__tabs">
			<button
				class="home-header__tab"
				:class="{ 'home-header__tab--active': active === 'recommend' }"
				hover-class="home-header__tab--pressed"
				hover-start-time="0"
				hover-stay-time="60"
				@click="selectTab('recommend')"
			>推荐</button>
			<button
				class="home-header__tab"
				:class="{ 'home-header__tab--active': active === 'discover' }"
				hover-class="home-header__tab--pressed"
				hover-start-time="0"
				hover-stay-time="60"
				@click="selectTab('discover')"
			>发现</button>
		</view>
	</view>
</template>

<script>
export default {
	name: 'HomeHeader',
	props: {
		active: { type: String, default: 'discover' }
	},
	emits: ['change'],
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
		selectTab(tab) {
			if (tab === this.active) return
			this.$emit('change', tab)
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
	gap: 12rpx;
}

.home-header__tab {
	display: flex;
	min-width: 96rpx;
	height: 88rpx;
	align-items: center;
	justify-content: center;
	padding: var(--spacing-touch-padding);
	border-radius: var(--radius-pill);
	background: rgba(255, 255, 255, 0.22);
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.36) inset;
	color: var(--color-text-muted);
	font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
	font-size: 30rpx;
	font-weight: 650;
	line-height: 1;
	transition: none;
}

.home-header__tab--active {
	background: var(--color-glass-bg);
	backdrop-filter: var(--blur-glass);
	-webkit-backdrop-filter: var(--blur-glass);
	box-shadow:
		0 0 0 1rpx var(--color-glass-border) inset,
		0 3rpx 8rpx rgba(255, 255, 255, 0.38) inset,
		var(--shadow-soft);
	color: var(--color-text-primary);
	font-weight: 850;
}

.home-header__tab--pressed {
	background: rgba(255, 255, 255, 0.34);
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.5) inset;
	color: var(--color-brand-green);
	transform: translateY(1rpx);
}
</style>
