<template>
	<view class="bottom-nav">
		<view
			class="bottom-nav__item"
			:class="{ 'bottom-nav__item--active': active === 'home' }"
			hover-class="bottom-nav__item--pressed"
			@click="openHome"
		>
			<image
				class="bottom-nav__icon"
				:src="active === 'home' ? '/static/birdora/nav/home-active.svg' : '/static/birdora/nav/home.svg'"
				mode="aspectFit"
			/>
			<text class="bottom-nav__label">首页</text>
		</view>
		<view
			class="bottom-nav__item"
			:class="{ 'bottom-nav__item--active': active === 'recognition' }"
			hover-class="bottom-nav__item--pressed"
			@click="openRecognition"
		>
			<image
				class="bottom-nav__icon"
				:src="active === 'recognition' ? '/static/birdora/nav/bird-active.svg' : '/static/birdora/nav/bird.svg'"
				mode="aspectFit"
			/>
			<text class="bottom-nav__label">识鸟</text>
		</view>
		<view
			class="bottom-nav__item"
			:class="{ 'bottom-nav__item--active': active === 'diary' }"
			hover-class="bottom-nav__item--pressed"
			@click="openDiary"
		>
			<image
				class="bottom-nav__icon"
				:src="active === 'diary' ? '/static/birdora/nav/notebook-active.svg' : '/static/birdora/nav/notebook.svg'"
				mode="aspectFit"
			/>
			<text class="bottom-nav__label">日记</text>
		</view>
		<view
			class="bottom-nav__item"
			:class="{ 'bottom-nav__item--active': active === 'profile' }"
			hover-class="bottom-nav__item--pressed"
			@click="openProfile"
		>
			<image
				class="bottom-nav__icon"
				:src="active === 'profile' ? '/static/birdora/nav/profile-active.svg' : '/static/birdora/nav/profile.svg'"
				mode="aspectFit"
			/>
			<text class="bottom-nav__label">我的</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'BottomNav',
	props: {
		active: { type: String, default: 'home' }
	},
	methods: {
		openHome() {
			if (this.active !== 'home') uni.redirectTo({ url: '/pages/home/index' })
		},
		openRecognition() {
			if (this.active !== 'recognition') uni.navigateTo({ url: '/subpackages/recognition/index' })
		},
		openDiary() {
			if (this.active !== 'diary') uni.redirectTo({ url: '/pages/diary/index' })
		},
		openProfile() {
			if (this.active !== 'profile') uni.redirectTo({ url: '/pages/profile/index' })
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
	padding-top: 4rpx;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	border-radius: 999rpx;
	color: #686d6a;
	transition: transform 0.16s ease-out;
}

.bottom-nav__item--active {
	width: 128rpx;
	height: 64rpx;
	margin-top: 6rpx;
	padding-top: 2rpx;
	justify-self: center;
	background: #e2ecde;
	border-radius: 18rpx;
	box-shadow: 0 5rpx 14rpx rgba(35, 79, 61, 0.09), 0 0 0 1rpx rgba(49, 94, 77, 0.05) inset;
	color: #0d513e;
}

.bottom-nav__item--pressed {
	transform: scale(0.95);
}

.bottom-nav__icon {
	display: block;
	width: 34rpx;
	height: 34rpx;
	flex: 0 0 34rpx;
}

.bottom-nav__label {
	margin-top: 0;
	font-size: 21rpx;
	font-weight: 500;
	line-height: 1.1;
	white-space: nowrap;
}

.bottom-nav__item--active .bottom-nav__label {
	font-weight: 650;
}
</style>
