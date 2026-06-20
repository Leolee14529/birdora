<template>
	<view class="page-shell review-detail">
		<AppHeader title="复盘详情" />
		<image class="detail-hero" :src="record.image" mode="aspectFill" />
		<view class="detail-card">
			<view class="detail-card__top">
				<text class="detail-card__title">{{ record.title }}</text>
				<text class="detail-card__status" :class="{ done: status === '已确认' }">{{ status }}</text>
			</view>
			<text class="detail-card__meta">{{ record.time }} · {{ record.location }}</text>
			<view class="detail-card__tags">
				<text v-for="tag in record.tags" :key="tag">#{{ tag }}</text>
			</view>
		</view>

		<view class="detail-section">
			<text class="detail-section__title">待确认内容</text>
			<view class="check-row">
				<text>识别鸟种</text>
				<text class="check-row__value">{{ record.species || '普通翠鸟' }}</text>
			</view>
			<view class="check-row">
				<text>素材完整度</text>
				<text class="check-row__value">{{ record.assets || '照片 4 张，音频 1 段' }}</text>
			</view>
		</view>

		<view class="detail-section">
			<text class="detail-section__title">复盘备注</text>
			<textarea v-model="note" class="detail-note" placeholder="补充地点、行为、设备识别偏差..." maxlength="240" />
		</view>

		<view class="detail-actions">
			<button class="detail-actions__secondary" :disabled="status === '已归档'" @click="archive">归档</button>
			<button class="detail-actions__primary" :disabled="status === '已确认'" @click="confirmRecord">{{ status === '已确认' ? '已确认' : '确认复盘' }}</button>
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import { getReviewRecord, saveReviewRecord } from '@/common/reviewAssets.js'

export default {
	components: { AppHeader },
	data() {
		return {
			note: '',
			record: { tags: [] },
			status: ''
		}
	},
	async onLoad(query) {
		const id = Number(query.id || 1)
		try {
			this.record = await getReviewRecord(id)
			this.status = this.record.status
			this.note = this.record.note || ''
		} catch (error) {
			uni.showToast({ title: error.message || '加载失败', icon: 'none' })
		}
	},
	methods: {
		async archive() {
			try {
				const updated = await saveReviewRecord(this.record.id, { note: this.note.trim(), status: '已归档' })
				this.record = updated
				this.status = '已归档'
				uni.showToast({ title: '已归档', icon: 'success' })
				setTimeout(() => uni.navigateBack(), 500)
			} catch (error) {
				uni.showToast({ title: error.message || '操作失败', icon: 'none' })
			}
		},
		async confirmRecord() {
			if (!this.note.trim()) {
				uni.showToast({ title: '请先补充复盘备注', icon: 'none' })
				return
			}
			try {
				const updated = await saveReviewRecord(this.record.id, { note: this.note.trim(), status: '已确认' })
				this.record = updated
				this.status = '已确认'
				uni.showToast({ title: '复盘已确认', icon: 'success' })
				setTimeout(() => uni.navigateBack(), 500)
			} catch (error) {
				uni.showToast({ title: error.message || '操作失败', icon: 'none' })
			}
		}
	}
}
</script>

<style scoped>
.review-detail {
	background: #f4f7f5;
}

.detail-hero {
	width: 100%;
	height: 330rpx;
	margin-top: 18rpx;
	border-radius: 26rpx;
	background: #e6ece8;
}

.detail-card,
.detail-section {
	margin-top: 22rpx;
	padding: 28rpx;
	border-radius: 24rpx;
	background: #ffffff;
	box-shadow: 0 12rpx 30rpx rgba(34, 69, 55, 0.05);
}

.detail-card__top {
	display: flex;
	align-items: flex-start;
	gap: 18rpx;
}

.detail-card__title {
	flex: 1;
	color: #162720;
	font-size: 32rpx;
	font-weight: 750;
}

.detail-card__status {
	padding: 9rpx 16rpx;
	border-radius: 20rpx;
	background: #fff2df;
	color: #c57a22;
	font-size: 20rpx;
}

.detail-card__status.done {
	background: #e8f6ee;
	color: #2c8a5d;
}

.detail-card__meta,
.check-row {
	margin-top: 16rpx;
	color: #7f8f88;
	font-size: 23rpx;
}

.detail-card__tags {
	display: flex;
	gap: 10rpx;
	margin-top: 16rpx;
	color: #47735f;
	font-size: 21rpx;
}

.detail-section__title {
	color: #182b23;
	font-size: 28rpx;
	font-weight: 700;
}

.check-row {
	display: flex;
	justify-content: space-between;
}

.check-row__value {
	color: #263b32;
}

.detail-note {
	width: 100%;
	height: 170rpx;
	margin-top: 18rpx;
	padding: 20rpx;
	border-radius: 18rpx;
	background: #f4f7f5;
	color: #21342c;
	font-size: 24rpx;
	line-height: 1.6;
}

.detail-actions {
	display: flex;
	gap: 18rpx;
	margin-top: 28rpx;
}

.detail-actions__secondary,
.detail-actions__primary {
	display: flex;
	height: 88rpx;
	flex: 1;
	align-items: center;
	justify-content: center;
	border-radius: 18rpx;
	font-size: 27rpx;
	font-weight: 700;
}

.detail-actions__secondary {
	background: #ffffff;
	color: #2f6b51;
}

.detail-actions__primary {
	background: #2f6b51;
	color: #ffffff;
}

.detail-actions__secondary[disabled],
.detail-actions__primary[disabled] {
	opacity: 0.55;
}
</style>
