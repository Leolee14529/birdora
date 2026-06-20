<template>
	<view class="entry-card glass-card" hover-class="entry-card--pressed" @click="handleClick">
		<view class="entry-card__icon">
			<text class="entry-card__icon-text">复</text>
		</view>

		<view class="entry-card__content">
			<text class="entry-card__title">复盘管理</text>
			<text class="entry-card__description">整理记录，回顾每一次观鸟体验</text>
		</view>

		<text class="entry-card__arrow">›</text>
	</view>
</template>

<script>
export default {
	name: 'AssetEntryCard',
	emits: ['select'],
	methods: {
		handleClick() {
			this.$emit('select')
		}
	}
}
</script>

<style scoped>
.entry-card {
	display: flex;
	align-items: center;
	gap: 24rpx;
	padding: 30rpx;
	transition: transform 120ms ease, opacity 120ms ease;
}

.entry-card--pressed {
	opacity: 0.78;
	transform: scale(0.99);
}

.entry-card__icon {
	display: flex;
	width: 88rpx;
	height: 88rpx;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 24rpx;
	background: #345c4c;
}

.entry-card__icon-text {
	color: #ffffff;
	font-size: 36rpx;
	font-weight: 700;
}

.entry-card__content {
	display: flex;
	min-width: 0;
	flex: 1;
	flex-direction: column;
	gap: 8rpx;
}

.entry-card__title {
	color: #19372d;
	font-size: 32rpx;
	font-weight: 650;
}

.entry-card__description {
	color: #7b8d86;
	font-size: 24rpx;
	line-height: 1.5;
}

.entry-card__arrow {
	color: #71847c;
	font-size: 52rpx;
	font-weight: 300;
}
</style>
