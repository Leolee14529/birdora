<template>
	<view class="message-list">
		<view v-for="item in messages" :key="item.name" class="message-row">
			<view class="message-row__avatar" :style="{ background: item.color }">
				<image v-if="item.icon" class="message-row__avatar-image" :src="item.icon" mode="aspectFit" />
				<text v-else>{{ item.avatar }}</text>
			</view>
			<view class="message-row__body">
				<text class="message-row__name">{{ item.name }}</text>
				<text class="message-row__preview">{{ item.preview }}</text>
			</view>
			<view class="message-row__meta">
				<text>{{ item.time }}</text>
				<view v-if="item.unread" class="message-row__dot"></view>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'MessageList',
	props: {
		messages: { type: Array, default: () => [] }
	}
}
</script>

<style scoped>
.message-list {
	display: flex;
	flex-direction: column;
	gap: 42rpx;
}

.message-row {
	display: flex;
	min-height: 108rpx;
	align-items: center;
}

.message-row__avatar {
	display: flex;
	width: 108rpx;
	height: 108rpx;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	color: #ffffff;
	font-size: 26rpx;
	font-weight: 700;
}

.message-row__avatar-image {
	width: 56rpx;
	height: 56rpx;
	filter: brightness(0) invert(1);
}

.message-row__body {
	display: flex;
	min-width: 0;
	flex: 1;
	flex-direction: column;
	gap: 18rpx;
	padding: 0 28rpx;
}

.message-row__name {
	overflow: hidden;
	font-size: 34rpx;
	font-weight: 800;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.message-row__preview {
	overflow: hidden;
	color: #929b97;
	font-size: 30rpx;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.message-row__meta {
	display: flex;
	height: 108rpx;
	align-items: flex-end;
	flex-direction: column;
	justify-content: space-between;
	color: #9da5a1;
	font-size: 30rpx;
}

.message-row__dot {
	width: 24rpx;
	height: 24rpx;
	border-radius: 50%;
	background: #ff514a;
}
</style>
