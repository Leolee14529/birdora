<template>
	<view class="home-section-header">
		<text class="home-section-header__title">{{ title }}</text>
	</view>
</template>

<script>
export default {
	name: 'HomeSectionHeader',
	props: {
		title: { type: String, default: '' }
	}
}
</script>

<style scoped>
.home-section-header {
	display: flex;
	min-width: 0;
	margin-bottom: var(--home-heading-content-gap, 20rpx);
	align-items: center;
}

.home-section-header__title {
	overflow: hidden;
	color: #17231e;
	font-size: var(--home-section-title-size, 30rpx);
	font-weight: var(--home-section-title-weight, 700);
	line-height: var(--home-section-title-line, 1.35);
	text-overflow: ellipsis;
	white-space: nowrap;
}
</style>
