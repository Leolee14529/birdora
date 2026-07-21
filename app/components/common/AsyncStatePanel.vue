<template>
	<view
		class="async-state glass-card"
		:class="`async-state--${state}`"
		:aria-role="state === 'error' ? 'alert' : 'status'"
		:aria-live="state === 'error' ? 'assertive' : 'polite'"
	>
		<view v-if="state === 'loading'" class="async-state__spinner" aria-hidden="true"></view>
		<text v-if="title" class="async-state__title">{{ title }}</text>
		<text v-if="description" class="async-state__description">{{ description }}</text>
		<button v-if="actionLabel" class="async-state__action" hover-class="button-hover" @click="$emit('action')">{{ actionLabel }}</button>
	</view>
</template>

<script>
export default {
	name: 'AsyncStatePanel',
	props: {
		state: { type: String, default: 'empty' },
		title: { type: String, default: '' },
		description: { type: String, default: '' },
		actionLabel: { type: String, default: '' }
	},
	emits: ['action']
}
</script>

<style scoped>
.async-state {
	display: flex;
	min-height: 180rpx;
	padding: 34rpx;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	color: var(--bd-text, #52655b);
	text-align: center;
}

.async-state__spinner {
	width: 34rpx;
	height: 34rpx;
	margin-bottom: 20rpx;
	border: 4rpx solid rgba(49, 94, 77, 0.18);
	border-top-color: var(--bd-brand-700, #315e4d);
	border-radius: 50%;
	animation: async-spin 0.9s linear infinite;
}

.async-state__title {
	color: var(--bd-text-strong, #13251d);
	font-size: 26rpx;
	font-weight: 800;
	line-height: 1.45;
}

.async-state__description {
	margin-top: 10rpx;
	color: var(--bd-text-muted, #71827a);
	font-size: 22rpx;
	line-height: 1.55;
}

.async-state__action {
	display: flex;
	min-width: 176rpx;
	height: 72rpx;
	margin-top: 22rpx;
	padding: 0 28rpx;
	align-items: center;
	justify-content: center;
	border-radius: var(--bd-radius-pill, 999rpx);
	background: var(--bd-brand-700, #315e4d);
	color: #ffffff;
	font-size: 23rpx;
	font-weight: 800;
}

@keyframes async-spin {
	to { transform: rotate(360deg); }
}
</style>
