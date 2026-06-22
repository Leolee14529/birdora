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

		<view class="bottom-nav__create" @click="publish">
			<view class="bottom-nav__create-btn">
				<view class="bottom-nav__plus"></view>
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
			<text v-if="item.badge" class="bottom-nav__badge">{{ item.badge }}</text>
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
				{ key: 'device', label: '设备', url: '/pages/device/index' },
				{ key: 'messages', label: '消息', url: '/pages/messages/index' },
				{ key: 'profile', label: '我的', url: '/pages/profile/index' }
			]
		}
	},
	computed: {
		leftItems() {
			return this.items.slice(0, 2)
		},
		rightItems() {
			return this.items.slice(2)
		}
	},
	methods: {
		open(item) {
			if (item.key === this.active) return
			uni.redirectTo({ url: item.url })
		},
		publish() {
			uni.navigateTo({ url: '/subpackages/social/publish/index' })
		}
	}
}
</script>

<style scoped>
.bottom-nav {
	position: fixed;
	right: 24rpx;
	bottom: calc(constant(safe-area-inset-bottom) + var(--dock-bottom-offset, 20rpx));
	bottom: calc(env(safe-area-inset-bottom) + var(--dock-bottom-offset, 20rpx));
	left: 24rpx;
	z-index: 20;
	display: grid;
	height: var(--dock-height, 112rpx);
	grid-template-columns: repeat(5, 1fr);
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

.bottom-nav__badge {
	position: absolute;
	top: -8rpx;
	left: 50%;
	display: flex;
	width: 38rpx;
	height: 38rpx;
	margin-left: 30rpx;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: #ff544d;
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.6) inset;
	color: #ffffff;
	font-size: 24rpx;
	font-weight: 800;
	line-height: 1;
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

.bottom-nav__plus {
	position: relative;
	width: 38rpx;
	height: 6rpx;
	border-radius: 4rpx;
	background: #ffffff;
}

.bottom-nav__plus::before {
	position: absolute;
	top: 50%;
	left: 50%;
	width: 6rpx;
	height: 38rpx;
	border-radius: 4rpx;
	background: #ffffff;
	content: '';
	transform: translate(-50%, -50%);
}
</style>
