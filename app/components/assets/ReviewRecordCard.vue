<template>
	<view class="record-card" hover-class="record-card--pressed" @click="$emit('open', record)">
		<PrivateMediaImage
			class="record-card__image"
			:src="record.image"
			fallback="/subpackages/assets/static/birdora/review/review-thumb-1.jpg"
			:aria-label="`${record.title || '观鸟记录'}的私人复盘照片`"
		/>
		<view class="record-card__body">
			<view class="record-card__top">
				<text class="record-card__title">{{ record.title }}</text>
				<text class="record-card__status" :class="statusClass">{{ record.status }}</text>
			</view>
			<text class="record-card__meta">{{ record.time }} · {{ record.location }}</text>
			<view class="record-card__tags">
				<text v-for="tag in record.tags" :key="tag" class="record-card__tag">#{{ tag }}</text>
			</view>
		</view>
	</view>
</template>

<script>
import PrivateMediaImage from '@/components/common/PrivateMediaImage.vue'

export default {
	name: 'ReviewRecordCard',
	components: { PrivateMediaImage },
	props: {
		record: { type: Object, required: true }
	},
	emits: ['open'],
	computed: {
		statusClass() {
			return {
				'record-card__status--done': this.record.status === '已确认',
				'record-card__status--archived': this.record.status === '已归档',
				'record-card__status--pending': this.record.status !== '已确认' && this.record.status !== '已归档'
			}
		}
	}
}
</script>

<style scoped>
.record-card {
	display: flex;
	gap: 20rpx;
	margin-bottom: 16rpx;
	padding: 18rpx;
	border-radius: 23rpx;
	background: #ffffff;
	box-shadow: 0 10rpx 30rpx rgba(34, 69, 55, 0.05);
	transition: opacity 120ms ease, transform 120ms ease;
}

.record-card--pressed {
	opacity: 0.82;
	transform: scale(0.99);
}

.record-card__image {
	width: 132rpx;
	height: 132rpx;
	flex-shrink: 0;
	border-radius: 18rpx;
	background: #e7ece9;
}

.record-card__body {
	display: flex;
	min-width: 0;
	flex: 1;
	flex-direction: column;
	justify-content: center;
}

.record-card__top {
	display: flex;
	align-items: flex-start;
	gap: 14rpx;
}

.record-card__title {
	min-width: 0;
	flex: 1;
	color: #14251f;
	font-size: 27rpx;
	font-weight: 700;
}

.record-card__status {
	flex-shrink: 0;
	padding: 8rpx 13rpx;
	border-radius: 18rpx;
	font-size: 18rpx;
}

.record-card__status--done {
	background: #e8f6ee;
	color: #2c8a5d;
}

.record-card__status--pending {
	background: #fff2df;
	color: #c57a22;
}

.record-card__status--archived {
	background: #eef1ef;
	color: #6f7f78;
}

.record-card__meta {
	margin-top: 10rpx;
	color: #86938e;
	font-size: 20rpx;
}

.record-card__tags {
	display: flex;
	gap: 8rpx;
	margin-top: 12rpx;
	overflow: hidden;
}

.record-card__tag {
	flex-shrink: 0;
	color: #47735f;
	font-size: 19rpx;
}
</style>
