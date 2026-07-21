<template>
	<view
		class="review-entry"
		hover-class="review-entry--pressed"
		:hover-stay-time="80"
		aria-role="button"
		aria-label="打开复盘管理"
		@click="$emit('select')"
	>
		<view class="review-entry__icon-wrap">
			<image
				class="review-entry__icon"
				src="/static/birdora/profile/clipboard-text.svg"
				mode="aspectFit"
				aria-hidden="true"
			/>
		</view>

		<view class="review-entry__content">
			<text class="review-entry__title">复盘管理</text>
			<text class="review-entry__description">整理待确认记录与观察笔记</text>
		</view>

		<view class="review-entry__action">
			<text>进入</text>
			<image class="review-entry__arrow" src="/static/birdora/profile/caret-right.svg" mode="aspectFit" aria-hidden="true" />
		</view>
	</view>
</template>

<script>
export default {
	name: 'ReviewEntryCard',
	emits: ['select']
}
</script>

<style scoped>
.review-entry {
	display: flex;
	min-height: 112rpx;
	align-items: center;
	padding: 22rpx 24rpx;
	border: 1rpx solid rgba(49, 94, 77, 0.12);
	border-radius: 24rpx;
	background: rgba(249, 248, 242, 0.92);
	box-shadow: 0 12rpx 28rpx rgba(23, 53, 42, 0.1);
	transition: transform 120ms ease, opacity 120ms ease;
}

.review-entry--pressed {
	opacity: 0.78;
	transform: scale(0.99);
}

.review-entry__icon-wrap {
	display: flex;
	width: 64rpx;
	height: 64rpx;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 18rpx;
	background: rgba(49, 94, 77, 0.1);
}

.review-entry__icon {
	width: 36rpx;
	height: 36rpx;
}

.review-entry__content {
	display: flex;
	min-width: 0;
	margin-left: 20rpx;
	flex: 1;
	flex-direction: column;
}

.review-entry__title {
	color: #19372d;
	font-size: 27rpx;
	font-weight: 750;
}

.review-entry__description {
	margin-top: 6rpx;
	overflow: hidden;
	color: #71827a;
	font-size: 20rpx;
	line-height: 1.35;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.review-entry__action {
	display: flex;
	margin-left: 18rpx;
	align-items: center;
	gap: 8rpx;
	color: #315e4d;
	font-size: 21rpx;
	font-weight: 750;
}

.review-entry__arrow {
	width: 20rpx;
	height: 24rpx;
	flex: 0 0 20rpx;
}
</style>
