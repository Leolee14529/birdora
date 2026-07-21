<template>
	<view class="bottom-nav">
		<button
			v-for="item in items"
			:key="item.key"
			class="bottom-nav__item"
			:class="{ 'bottom-nav__item--active': active === item.key }"
			hover-class="bottom-nav__item--pressed"
			:hover-stay-time="80"
			:aria-label="item.label"
			:aria-current="active === item.key ? 'page' : null"
			@click="open(item)"
		>
			<view class="bottom-nav__content">
				<image class="bottom-nav__icon" :src="active === item.key ? item.activeIcon : item.icon" mode="aspectFit" aria-hidden="true" />
				<text class="bottom-nav__label">{{ item.label }}</text>
			</view>
		</button>
	</view>
</template>

<script>
import { redirect, ROUTES } from '@/common/routes.js'

export default {
	name: 'BottomNav',
	props: {
		active: { type: String, default: 'home' }
	},
	data() {
		return {
			items: [
				{ key: 'home', label: '首页', url: ROUTES.HOME, icon: '/static/birdora/nav/home.svg', activeIcon: '/static/birdora/nav/home-active.svg' },
				{ key: 'recognition', label: '识鸟', url: ROUTES.RECOGNITION, icon: '/static/birdora/nav/bird.svg', activeIcon: '/static/birdora/nav/bird-active.svg' },
				{ key: 'diary', label: '日记', url: ROUTES.DIARY, icon: '/static/birdora/nav/notebook.svg', activeIcon: '/static/birdora/nav/notebook-active.svg' },
				{ key: 'profile', label: '我的', url: ROUTES.PROFILE, icon: '/static/birdora/nav/profile.svg', activeIcon: '/static/birdora/nav/profile-active.svg' }
			]
		}
	},
	methods: {
		open(item) {
			if (this.active !== item.key) redirect(item.url)
		}
	}
}
</script>

<style scoped>
.bottom-nav {
	position: fixed;
	right: 0;
	bottom: 0;
	left: 0;
	z-index: 30;
	display: grid;
	height: calc(76rpx + constant(safe-area-inset-bottom));
	height: calc(76rpx + env(safe-area-inset-bottom));
	grid-template-columns: repeat(4, 1fr);
	align-items: start;
	padding: 0 22rpx constant(safe-area-inset-bottom);
	padding: 0 22rpx env(safe-area-inset-bottom);
	border-top: 1rpx solid rgba(39, 60, 51, 0.1);
	background: rgba(255, 255, 252, 0.98);
	box-shadow: 0 -5rpx 20rpx rgba(28, 49, 40, 0.055);
	backdrop-filter: blur(24px) saturate(120%);
	-webkit-backdrop-filter: blur(24px) saturate(120%);
}

.bottom-nav__item {
	position: relative;
	display: flex;
	width: 100%;
	min-width: 0;
	height: 76rpx;
	align-items: center;
	justify-content: center;
	border-radius: var(--bd-radius-pill, 999rpx);
	color: #686d6a;
	line-height: 1;
}

.bottom-nav__content {
	display: flex;
	width: 128rpx;
	height: 64rpx;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	border-radius: 18rpx;
	transition: opacity var(--bd-motion-fast, 0.16s ease-out), transform var(--bd-motion-fast, 0.16s ease-out);
}

.bottom-nav__item--active .bottom-nav__content {
	background: #e2ecde;
	box-shadow: 0 5rpx 14rpx rgba(35, 79, 61, 0.09), 0 0 0 1rpx rgba(49, 94, 77, 0.05) inset;
	color: var(--bd-brand-800, #0d513e);
}

.bottom-nav__item--pressed .bottom-nav__content {
	opacity: 0.82;
	transform: scale(0.96);
}

.bottom-nav__icon {
	display: block;
	width: 36rpx;
	height: 36rpx;
	flex: 0 0 36rpx;
}

.bottom-nav__label {
	margin-top: 0;
	font-size: 23rpx;
	font-weight: 500;
	line-height: 1.1;
	white-space: nowrap;
}

.bottom-nav__item--active .bottom-nav__label {
	font-weight: 650;
}
</style>
