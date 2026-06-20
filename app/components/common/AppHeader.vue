<template>
	<view class="app-header" :class="{ 'app-header--dark': dark, 'app-header--left': left }">
		<view class="app-header__side">
			<text v-if="back" class="app-header__back" @click="goBack">←</text>
		</view>
		<text class="app-header__title">{{ title }}</text>
		<view class="app-header__side app-header__side--right">
			<text v-if="action" class="app-header__action" @click="$emit('action')">{{ action }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'AppHeader',
	props: {
		title: { type: String, default: '' },
		action: { type: String, default: '' },
		back: { type: Boolean, default: true },
		dark: { type: Boolean, default: false },
		left: { type: Boolean, default: false }
	},
	emits: ['action'],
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
.app-header {
	display: flex;
	height: 76rpx;
	align-items: center;
	justify-content: space-between;
	color: #111a16;
}

.app-header--dark {
	color: #ffffff;
}

.app-header__side {
	display: flex;
	width: 120rpx;
	align-items: center;
}

.app-header__side--right {
	justify-content: flex-end;
}

.app-header__back {
	padding: 0 22rpx 8rpx 0;
	font-size: 44rpx;
	font-weight: 400;
	line-height: 1;
}

.app-header--left {
	justify-content: flex-start;
}

.app-header--left .app-header__side {
	width: auto;
}

.app-header--left .app-header__back {
	padding: 0 26rpx 0 0;
}

.app-header--left .app-header__title {
	font-size: 38rpx;
}

.app-header--left .app-header__side--right {
	margin-left: auto;
}

.app-header__title {
	font-size: 30rpx;
	font-weight: 700;
}

.app-header__action {
	color: #39745b;
	font-size: 25rpx;
	font-weight: 600;
}
</style>
