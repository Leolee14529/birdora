<template>
	<button
		class="back-button"
		hover-class="back-button--pressed"
		:hover-stay-time="80"
		aria-label="返回上一页"
		@click="goBack"
	>
		<view class="back-button__circle">
			<image class="back-button__icon" src="/static/birdora/icons/caret-left-white.svg" mode="aspectFit" aria-hidden="true" />
		</view>
	</button>
</template>

<script>
import { backOrRedirect, ROUTES } from '@/common/routes.js'

export default {
	name: 'BackButton',
	props: {
		fallbackUrl: { type: String, default: ROUTES.HOME }
	},
	methods: {
		goBack() {
			backOrRedirect(this.fallbackUrl)
		}
	}
}
</script>

<style scoped>
.back-button {
	display: flex;
	width: 88rpx;
	height: 88rpx;
	flex-shrink: 0;
	align-items: center;
	justify-content: flex-start;
}

.back-button__circle {
	display: flex;
	width: 68rpx;
	height: 68rpx;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: var(--bd-brand-800, #174d3a);
	box-shadow:
		0 0 0 2rpx rgba(255, 255, 255, 0.16) inset,
		var(--bd-shadow-control, 0 8rpx 18rpx rgba(20, 69, 52, 0.22));
	transition: opacity var(--bd-motion-fast, 160ms ease), transform var(--bd-motion-fast, 160ms ease);
}

.back-button__icon {
	width: 30rpx;
	height: 30rpx;
}

.back-button--pressed .back-button__circle {
	opacity: 0.84;
	transform: scale(0.96);
}
</style>
