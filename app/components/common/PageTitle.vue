<template>
	<view class="page-title" :class="{ 'page-title--dark': dark }">
		<text class="page-title__title">{{ title }}</text>
		<text v-if="subtitle" class="page-title__subtitle">{{ subtitle }}</text>
	</view>
</template>

<script>
export default {
	name: 'PageTitle',
	props: {
		title: { type: String, required: true },
		subtitle: { type: String, default: '' },
		dark: { type: Boolean, default: false }
	}
}
</script>

<style scoped>
.page-title {
	display: flex;
	flex-direction: column;
}

.page-title__title {
	display: block;
	color: #17231e;
	font-size: 43rpx;
	font-weight: 750;
}

.page-title__subtitle {
	display: block;
	margin-top: 13rpx;
	color: #738078;
	font-size: 24rpx;
}

.page-title--dark .page-title__title {
	color: #ffffff;
}

.page-title--dark .page-title__subtitle {
	color: rgba(255, 255, 255, 0.68);
}
</style>
