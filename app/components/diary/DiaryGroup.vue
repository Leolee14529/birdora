<template>
	<view class="diary-group">
		<view class="diary-group__heading">
			<view class="diary-group__dot"></view>
			<text>{{ group.title }}</text>
		</view>
		<view v-for="record in group.records" :key="record.id" class="diary-card glass-card" hover-class="glass-pressed" @click="$emit('select', record)">
			<image class="diary-card__image" :src="record.image" mode="aspectFill" />
			<view class="diary-card__body">
				<view class="diary-card__title-row">
					<text class="diary-card__name">{{ record.name }}</text>
					<text class="diary-card__status" :class="{ 'diary-card__status--pending': !record.confirmed }">{{ record.confirmed ? '已确认' : '待确认' }}</text>
				</view>
				<text v-if="record.latin" class="diary-card__latin">{{ record.latin }}</text>
				<text class="diary-card__meta">{{ record.time }} · {{ record.location }}</text>
			</view>
			<text class="diary-card__open">查看</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'DiaryGroup',
	props: {
		group: { type: Object, required: true }
	},
	emits: ['select']
}
</script>

<style scoped>
.diary-group {
	margin-top: 34rpx;
}

.diary-group__heading {
	display: flex;
	margin-bottom: 16rpx;
	align-items: center;
	gap: 12rpx;
	color: #465c52;
	font-size: 23rpx;
	font-weight: 750;
}

.diary-group__dot {
	width: 10rpx;
	height: 10rpx;
	border-radius: 50%;
	background: #c5a256;
}

.diary-card {
	display: flex;
	min-height: 132rpx;
	margin-bottom: 18rpx;
	padding: 16rpx;
	align-items: center;
}

.diary-card__image {
	width: 100rpx;
	height: 100rpx;
	flex-shrink: 0;
	border-radius: 20rpx;
}

.diary-card__body {
	display: flex;
	min-width: 0;
	margin-left: 20rpx;
	flex: 1;
	flex-direction: column;
}

.diary-card__title-row {
	display: flex;
	min-width: 0;
	align-items: center;
}

.diary-card__name {
	overflow: hidden;
	color: #17352a;
	font-size: 27rpx;
	font-weight: 800;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.diary-card__status {
	margin-left: 12rpx;
	padding: 5rpx 10rpx;
	border-radius: 999rpx;
	background: rgba(49, 94, 77, 0.12);
	color: #315e4d;
	font-size: 18rpx;
	white-space: nowrap;
}

.diary-card__status--pending {
	background: rgba(197, 162, 86, 0.16);
	color: #8b6c27;
}

.diary-card__latin,
.diary-card__meta {
	margin-top: 5rpx;
	overflow: hidden;
	color: #78877f;
	font-size: 19rpx;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.diary-card__open {
	margin-left: 12rpx;
	color: #315e4d;
	font-size: 21rpx;
	font-weight: 800;
}
</style>
