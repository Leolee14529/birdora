<template>
	<view class="page-shell review-detail">
		<AppHeader title="复盘详情" />
		<AsyncStatePanel v-if="loading" class="detail-state" state="loading" title="正在读取复盘详情…" />
		<AsyncStatePanel v-else-if="errorText" class="detail-state" state="error" title="复盘详情加载失败" :description="errorText" action-label="返回" @action="goBack" />
		<template v-else-if="record">
			<PrivateMediaImage
				class="detail-hero"
				:src="record.image"
				:fallback="reviewFallback"
				:aria-label="`${record.title || '观鸟记录'}的私人复盘照片`"
			/>
			<view class="detail-card">
				<view class="detail-card__top">
					<text class="detail-card__title">{{ record.title }}</text>
					<text class="detail-card__status" :class="{ done: status === '已确认' }">{{ status }}</text>
				</view>
				<text class="detail-card__meta">{{ record.time }} · {{ record.location || '未记录地点' }}</text>
				<view v-if="record.tags.length" class="detail-card__tags">
					<text v-for="tag in record.tags" :key="tag">#{{ tag }}</text>
				</view>
			</view>

			<view class="detail-section">
				<text class="detail-section__title">待确认内容</text>
				<view class="check-row">
					<text>识别鸟种</text>
					<text class="check-row__value">{{ record.species || '待确认' }}</text>
				</view>
				<view class="check-row">
					<text>素材完整度</text>
					<text class="check-row__value">{{ record.assets }}</text>
				</view>
			</view>

			<view class="detail-section">
				<text class="detail-section__title">复盘备注</text>
				<textarea v-model="note" class="detail-note" placeholder="补充地点、行为、设备识别偏差..." maxlength="240" />
			</view>

			<view class="detail-actions">
				<button class="detail-actions__secondary" :disabled="saving || status === '已归档'" @click="archive">归档</button>
				<button class="detail-actions__primary" :disabled="saving || status === '已确认'" @click="confirmRecord">{{ saving ? '保存中…' : (status === '已确认' ? '已确认' : '确认复盘') }}</button>
			</view>
		</template>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import AsyncStatePanel from '@/components/common/AsyncStatePanel.vue'
import PrivateMediaImage from '@/components/common/PrivateMediaImage.vue'
import { getReviewRecord, reviewImages, saveReviewRecord } from '@/common/reviewAssets.js'
import { backOrRedirect, ROUTES } from '@/common/routes.js'

export default {
	components: { AppHeader, AsyncStatePanel, PrivateMediaImage },
	data() {
		return {
			errorText: '',
			loading: true,
			note: '',
			record: null,
			reviewFallback: reviewImages.fallback,
			saving: false,
			status: ''
		}
	},
	onLoad(query) {
		const id = Number(query.id)
		if (!Number.isInteger(id) || id <= 0) {
			this.loading = false
			this.errorText = '复盘记录编号无效'
			return
		}
		this.load(id)
	},
	methods: {
		async load(id) {
			this.loading = true
			this.errorText = ''
			this.record = null
			try {
				this.record = await getReviewRecord(id)
				this.status = this.record.status
				this.note = this.record.note || ''
			} catch (error) {
				this.errorText = error.message || '复盘详情加载失败'
			} finally {
				this.loading = false
			}
		},
		goBack() {
			backOrRedirect(ROUTES.DIARY)
		},
		async persist(patch, successTitle) {
			if (!this.record || !this.record.id || this.saving) return
			this.saving = true
			try {
				const updated = await saveReviewRecord(this.record.id, patch)
				this.record = updated
				this.status = updated.status
				uni.showToast({ title: successTitle, icon: 'success' })
				setTimeout(() => uni.navigateBack(), 500)
			} catch (error) {
				uni.showToast({ title: error.message || '操作失败', icon: 'none' })
			} finally {
				this.saving = false
			}
		},
		async archive() {
			await this.persist({ note: this.note.trim(), status: '已归档' }, '已归档')
		},
		async confirmRecord() {
			if (!this.record || this.saving) return
			if (!this.note.trim()) {
				uni.showToast({ title: '请先补充复盘备注', icon: 'none' })
				return
			}
			await this.persist({ note: this.note.trim(), status: '已确认' }, '复盘已确认')
		}
	}
}
</script>

<style scoped>
.review-detail {
	background: #f4f7f5;
}

.detail-state {
	margin-top: 28rpx;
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
