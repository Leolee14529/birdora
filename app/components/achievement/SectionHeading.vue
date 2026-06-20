<template>
	<view class="ach-section-heading">
		<text class="section-title">{{ title }}</text>
		<view v-if="actionText" class="section-action" @click="$emit('action')">
			<text class="section-action-text">{{ actionText }}</text>
			<view class="chevron"></view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'AchievementSectionHeading',
	props: {
		title: { type: String, default: '' },
		actionText: { type: String, default: '' }
	},
	emits: ['action']
}
</script>

<style scoped>
.ach-section-heading {
	width: 100%;
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.section-title {
	color: #090909;
	font-size: 34rpx;
	font-weight: 700;
	line-height: 1;
}

.section-action {
	display: flex;
	align-items: center;
	gap: 14rpx;
}

.section-action-text {
	color: #83888d;
	font-size: 28rpx;
	line-height: 1;
}

.chevron {
	width: 16rpx;
	height: 16rpx;
	border-top: 4rpx solid #90959a;
	border-right: 4rpx solid #90959a;
	transform: rotate(45deg);
}
</style>
