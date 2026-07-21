<template>
	<view class="navigation-header" :class="{ 'navigation-header--dark': dark, 'navigation-header--left': left }">
		<view class="navigation-header__side">
			<BackButton v-if="back" />
		</view>
		<text class="navigation-header__title">{{ title }}</text>
		<view class="navigation-header__side navigation-header__side--right">
			<text
				v-if="action"
				class="navigation-header__action"
				hover-class="navigation-header__action--pressed"
				aria-role="button"
				:aria-label="action"
				@click="$emit('action')"
			>{{ action }}</text>
		</view>
	</view>
</template>

<script>
import BackButton from '@/components/common/BackButton.vue'

export default {
	name: 'NavigationHeader',
	components: { BackButton },
	props: {
		title: { type: String, default: '' },
		action: { type: String, default: '' },
		back: { type: Boolean, default: true },
		dark: { type: Boolean, default: false },
		left: { type: Boolean, default: false }
	},
	emits: ['action']
}
</script>

<style scoped>
.navigation-header {
	position: relative;
	display: flex;
	height: 88rpx;
	align-items: center;
	justify-content: space-between;
	color: #111a16;
}

.navigation-header--dark {
	color: #ffffff;
}

.navigation-header__side {
	display: flex;
	width: 120rpx;
	height: 88rpx;
	align-items: center;
}

.navigation-header__side--right {
	justify-content: flex-end;
}

.navigation-header__title {
	font-size: 30rpx;
	font-weight: 700;
}

.navigation-header__action {
	display: flex;
	min-height: 64rpx;
	align-items: center;
	color: #39745b;
	font-size: 25rpx;
	font-weight: 650;
}

.navigation-header__action--pressed {
	opacity: 0.7;
}

.navigation-header--left {
	justify-content: flex-start;
}

.navigation-header--left .navigation-header__side {
	width: 88rpx;
}

.navigation-header--left .navigation-header__title {
	margin-left: 10rpx;
	font-size: 38rpx;
}

.navigation-header--left .navigation-header__side--right {
	width: auto;
	margin-left: auto;
}
</style>
