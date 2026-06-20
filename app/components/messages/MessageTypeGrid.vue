<template>
	<view class="message-types">
		<view v-for="type in types" :key="type.label" class="message-type">
			<view class="message-type__icon glass-pill">
				<image class="message-type__image" :src="type.icon" mode="aspectFit" />
				<text v-if="type.badge" class="message-type__badge">{{ type.badge }}</text>
			</view>
			<text>{{ type.label }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'MessageTypeGrid',
	props: {
		types: { type: Array, default: () => [] }
	}
}
</script>

<style scoped>
.message-types {
	display: flex;
	margin-bottom: 76rpx;
	justify-content: space-around;
}

.message-type {
	display: flex;
	align-items: center;
	flex-direction: column;
	gap: 18rpx;
	font-size: 22rpx;
}

.message-type__icon {
	position: relative;
	display: flex;
	width: 118rpx;
	height: 118rpx;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
}

.message-type__image {
	width: 60rpx;
	height: 60rpx;
}

.message-type__badge {
	position: absolute;
	top: -8rpx;
	right: -8rpx;
	display: flex;
	min-width: 42rpx;
	height: 42rpx;
	padding: 0 8rpx;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: #ff514a;
	color: #ffffff;
	font-size: 25rpx;
	line-height: 42rpx;
}
</style>
