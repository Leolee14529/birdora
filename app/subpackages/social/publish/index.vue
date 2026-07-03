<template>
	<view class="page-shell publish-page">
		<AppHeader title="社区发布" />

		<view class="publish-placeholder glass-card">
			<view class="publish-placeholder__status">
				<view class="publish-placeholder__status-dot"></view>
				<text>功能调整中</text>
			</view>

			<view class="publish-placeholder__icon">
				<text class="publish-placeholder__icon-mark">✦</text>
			</view>

			<text class="publish-placeholder__title">社区发布暂未开放</text>
			<text class="publish-placeholder__description">
				我们正在完善内容审核和用户保护机制。当前版本暂不提供公开发布、图片上传或内容提交功能。
			</text>

			<view class="publish-placeholder__divider"></view>

			<view class="publish-placeholder__available">
				<text class="publish-placeholder__available-title">你仍然可以</text>
				<view class="publish-placeholder__available-item">
					<text class="publish-placeholder__check">✓</text>
					<text>浏览社区精选观鸟内容</text>
				</view>
				<view class="publish-placeholder__available-item">
					<text class="publish-placeholder__check">✓</text>
					<text>查看和管理个人观测记录</text>
				</view>
			</view>

			<view class="publish-placeholder__actions">
				<button class="primary-button" hover-class="glass-pressed" @click="openRecommend">浏览社区内容</button>
				<button class="publish-placeholder__secondary" hover-class="glass-pressed" @click="openRecords">查看观测记录</button>
			</view>
		</view>

		<view class="publish-page__notice">
			<text>本页不会读取相册、上传图片或提交内容。</text>
			<text>公开发布功能将在内容审核、举报和处置能力完善后开放。</text>
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'

export default {
	components: { AppHeader },
	methods: {
		openRecommend() {
			uni.redirectTo({ url: '/pages/recommend/index' })
		},
		openRecords() {
			uni.redirectTo({ url: '/subpackages/social/records/index' })
		}
	}
}
</script>

<style scoped>
.publish-page {
	display: flex;
	box-sizing: border-box;
	min-height: 100vh;
	flex-direction: column;
	gap: 28rpx;
	padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
}

.publish-placeholder {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 40rpx 34rpx 34rpx;
}

.publish-placeholder__status {
	display: flex;
	align-items: center;
	align-self: flex-start;
	gap: 12rpx;
	padding: 12rpx 20rpx;
	border-radius: 999rpx;
	background: rgba(205, 170, 90, 0.16);
	color: #725c27;
	font-size: 23rpx;
	font-weight: 700;
}

.publish-placeholder__status-dot {
	width: 12rpx;
	height: 12rpx;
	border-radius: 50%;
	background: #c49b3e;
}

.publish-placeholder__icon {
	display: flex;
	width: 132rpx;
	height: 132rpx;
	margin-top: 44rpx;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: linear-gradient(145deg, rgba(62, 116, 94, 0.16), rgba(49, 95, 77, 0.08));
	box-shadow: 0 0 0 1rpx rgba(62, 116, 94, 0.12) inset;
}

.publish-placeholder__icon-mark {
	color: #315f4d;
	font-size: 64rpx;
	line-height: 1;
}

.publish-placeholder__title {
	margin-top: 30rpx;
	color: #111a16;
	font-size: 42rpx;
	font-weight: 800;
	line-height: 1.3;
	text-align: center;
}

.publish-placeholder__description {
	margin-top: 18rpx;
	color: #5f6b66;
	font-size: 27rpx;
	line-height: 1.7;
	text-align: center;
}

.publish-placeholder__divider {
	width: 100%;
	height: 1rpx;
	margin: 34rpx 0 28rpx;
	background: rgba(49, 94, 77, 0.12);
}

.publish-placeholder__available {
	display: flex;
	width: 100%;
	flex-direction: column;
	gap: 16rpx;
}

.publish-placeholder__available-title {
	margin-bottom: 2rpx;
	color: #17231e;
	font-size: 27rpx;
	font-weight: 700;
}

.publish-placeholder__available-item {
	display: flex;
	align-items: center;
	gap: 14rpx;
	color: #3d4a44;
	font-size: 26rpx;
	line-height: 1.55;
}

.publish-placeholder__check {
	display: flex;
	width: 34rpx;
	height: 34rpx;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	border-radius: 50%;
	background: rgba(49, 95, 77, 0.12);
	color: #315f4d;
	font-size: 22rpx;
	font-weight: 800;
}

.publish-placeholder__actions {
	display: flex;
	width: 100%;
	margin-top: 34rpx;
	flex-direction: column;
	gap: 18rpx;
}

.publish-placeholder__secondary {
	display: flex;
	width: 100%;
	height: 88rpx;
	align-items: center;
	justify-content: center;
	border: 1rpx solid rgba(49, 95, 77, 0.18);
	border-radius: 18rpx;
	background: rgba(255, 255, 255, 0.44);
	color: #315f4d;
	font-size: 29rpx;
	font-weight: 650;
}

.publish-page__notice {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 14rpx;
	padding: 4rpx 24rpx 0;
	color: #6f7b75;
	font-size: 23rpx;
	line-height: 1.6;
	text-align: center;
}

</style>
