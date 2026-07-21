<template>
	<view class="bottom-nav glass-pill">
		<view
			v-for="item in leftItems"
			:key="item.key"
			class="bottom-nav__item"
			:class="{ 'bottom-nav__item--active': active === item.key }"
			@click="open(item)"
		>
			<text class="bottom-nav__label">{{ item.label }}</text>
		</view>

		<view class="bottom-nav__create" @click="openRecognition">
			<view class="bottom-nav__create-btn">
				<text class="bottom-nav__create-label">识别</text>
			</view>
		</view>

		<view
			v-for="item in rightItems"
			:key="item.key"
			class="bottom-nav__item"
			:class="{ 'bottom-nav__item--active': active === item.key }"
			@click="open(item)"
		>
			<text class="bottom-nav__label">{{ item.label }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'BottomNav',
	props: {
		active: { type: String, default: 'home' }
	},
	data() {
		return {
			items: [
				{ key: 'home', label: '首页', url: '/pages/home/index' },
				{ key: 'diary', label: '日记', url: '/pages/diary/index' },
				{ key: 'profile', label: '我的', url: '/pages/profile/index' }
			]
		}
	},
	computed: {
		leftItems() {
			return this.items.slice(0, 1)
		},
		rightItems() {
			return this.items.slice(1)
		}
	},
	methods: {
		open(item) {
			if (item.key === this.active) return
			uni.redirectTo({ url: item.url })
		},
		openRecognition() {
			uni.navigateTo({ url: '/subpackages/recognition/index' })
		}
	}
}
</script>

<style scoped>
.bottom-nav {
	position: fixed;
	right: 24rpx;
	bottom: calc(env(safe-area-inset-bottom) + 20rpx);
	left: 24rpx;
	z-index: 20;
	display: grid;
	height: 112rpx;
	grid-template-columns: repeat(4, 1fr);
	align-items: center;
	padding: 0 18rpx;
}

.bottom-nav__item {
	position: relative;
	display: flex;
	min-width: 0;
	height: 72rpx;
	align-items: center;
	justify-content: center;
	color: #6f7b75;
}

.bottom-nav__item--active {
	color: #2f5e4d;
	font-weight: 800;
}

.bottom-nav__label {
	font-size: 32rpx;
	font-weight: inherit;
	line-height: 1.15;
	white-space: nowrap;
}

.bottom-nav__create {
	position: relative;
	display: flex;
	width: 108rpx;
	height: 68rpx;
	align-items: center;
	justify-content: center;
	justify-self: center;
}

.bottom-nav__create-btn {
	display: flex;
	width: 104rpx;
	height: 68rpx;
	align-items: center;
	justify-content: center;
	border-radius: 999rpx;
	background: linear-gradient(135deg, #3e745e, #2f6b51);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.35) inset,
		0 8rpx 18rpx rgba(47, 107, 70, 0.32);
}

.bottom-nav__create-label {
	color: #ffffff;
	font-size: 30rpx;
	font-weight: 850;
	line-height: 1;
	white-space: nowrap;
}
</style>
