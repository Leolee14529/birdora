<template>
	<view class="record-group">
		<view class="record-group__heading">
			<view class="record-group__dot"></view>
			<text>{{ group.title }}</text>
		</view>
		<view v-for="record in group.records" :key="record.time" class="record-card">
			<text class="record-card__time">{{ record.time }}</text>
			<image class="record-card__image" :src="record.image" mode="aspectFill" />
			<view class="record-card__body">
				<text class="record-card__name">{{ record.name }}</text>
				<text class="record-card__location">⌖ {{ record.location }}</text>
			</view>
			<text class="record-card__bookmark">♧</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'RecordGroup',
	props: {
		group: { type: Object, required: true }
	}
}
</script>

<style scoped>
.record-group {
	margin-top: 28rpx;
}

.record-group__heading {
	display: flex;
	margin-bottom: 17rpx;
	align-items: center;
	gap: 12rpx;
	font-size: 23rpx;
	font-weight: 650;
}

.record-group__dot {
	width: 10rpx;
	height: 10rpx;
	border-radius: 50%;
	background: #2d805c;
}

.record-card {
	display: flex;
	height: 116rpx;
	margin-bottom: 15rpx;
	align-items: center;
	padding: 13rpx 18rpx;
	border-radius: 17rpx;
	background: #ffffff;
	box-shadow: 0 8rpx 24rpx rgba(30, 59, 47, 0.04);
}

.record-card__time {
	width: 70rpx;
	font-size: 22rpx;
	font-weight: 650;
}

.record-card__image {
	width: 84rpx;
	height: 84rpx;
	border-radius: 14rpx;
}

.record-card__body {
	display: flex;
	flex: 1;
	flex-direction: column;
	gap: 11rpx;
	padding: 0 18rpx;
}

.record-card__name {
	font-size: 25rpx;
	font-weight: 650;
}

.record-card__location {
	color: #8c9792;
	font-size: 19rpx;
}

.record-card__bookmark {
	font-size: 29rpx;
}
</style>
