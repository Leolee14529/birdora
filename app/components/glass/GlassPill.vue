<template>
	<view
		class="glass-pill glass-pill-wrap"
		:class="dark ? 'glass-pill--dark' : ''"
		hover-class="glass-pressed"
		:hover-stay-time="120"
		:style="{ padding: padding }"
		@click="$emit('click')"
	>
		<slot></slot>
	</view>
</template>

<script>
export default {
	name: 'GlassPill',
	props: {
		dark: { type: Boolean, default: false },
		padding: { type: String, default: '20rpx 42rpx' }
	}
}
</script>

<style scoped>
.glass-pill-wrap {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	overflow: hidden;
}

.glass-pill--dark {
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.05));
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.25) inset,
		0 12rpx 32rpx rgba(0, 0, 0, 0.3);
}
</style>
