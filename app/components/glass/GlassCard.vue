<template>
	<view
		class="glass-card glass-card-wrap"
		:class="[dark ? 'glass-dark' : '', interactive ? 'glass-interactive' : '']"
		:hover-class="interactive ? 'glass-pressed' : 'none'"
		:hover-stay-time="120"
		:style="{ padding: padding }"
		@click="$emit('click')"
	>
		<slot></slot>
	</view>
</template>

<script>
export default {
	name: 'GlassCard',
	props: {
		dark: { type: Boolean, default: false },
		interactive: { type: Boolean, default: false },
		padding: { type: String, default: '30rpx 34rpx' }
	}
}
</script>

<style scoped>
.glass-card-wrap {
	overflow: hidden;
}
</style>
