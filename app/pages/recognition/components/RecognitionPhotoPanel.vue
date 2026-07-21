<template>
	<view class="recognition-card glass-card">
		<view class="preview-shell">
			<button v-if="imagePath" class="preview-button" aria-label="查看待识别照片原图" @click="$emit('preview')">
				<image class="preview" :src="imagePath" mode="aspectFill" aria-hidden="true" />
				<text class="preview-badge glass-pill">查看原图</text>
			</button>
			<view v-else class="empty-preview">
				<image class="empty-preview__image" src="/static/birdora/egret.jpg" mode="aspectFill" aria-hidden="true" />
				<view class="empty-preview__shade"></view>
				<view class="empty-preview__copy glass-pill">
					<text>让鸟成为画面主角</text>
				</view>
			</view>
		</view>
		<view v-if="!imagePath" class="photo-tips" aria-label="拍摄建议">
			<text>✓ 主体清晰</text><text>✓ 光线充足</text><text>✓ 单只鸟更佳</text>
		</view>
		<view v-if="serviceState !== 'ready'" class="service-state" :class="`service-state--${serviceState}`" aria-role="status" aria-live="polite">
			<view v-if="serviceState === 'checking'" class="spinner" aria-hidden="true"></view>
			<view class="service-state__copy">
				<text class="service-state__title">{{ serviceState === 'checking' ? '正在检查识别服务' : 'AI 识别暂不可用' }}</text>
				<text class="service-state__desc">{{ serviceState === 'checking' ? '通常只需要几秒' : serviceMessage }}</text>
			</view>
			<button v-if="serviceState === 'unavailable'" class="service-state__retry" hover-class="glass-pressed" @click="$emit('check-service')">重新检测</button>
		</view>
		<view v-if="!busy && serviceState === 'ready'" class="source-actions">
			<button class="primary-button source-actions__primary" hover-class="glass-pressed" @click="$emit('camera')">{{ imagePath ? '再拍一张' : '拍照识别' }}</button>
			<button class="source-actions__secondary glass-pill" hover-class="glass-pressed" @click="$emit('album')">从相册选择</button>
		</view>
		<button v-if="state === 'failed' && taskId && serviceState === 'ready'" class="retry-button glass-pill" hover-class="glass-pressed" @click="$emit('retry')">使用当前图片重试</button>
		<view v-if="busy" class="progress" aria-role="status" aria-live="polite">
			<view class="progress__headline"><view class="spinner" aria-hidden="true"></view><text>{{ progressText }}</text></view>
			<view class="progress__steps" aria-hidden="true">
				<view v-for="(step, index) in steps" :key="step" class="progress__step" :class="{ 'progress__step--active': index === progressIndex, 'progress__step--complete': index < progressIndex }"><view class="progress__dot"></view><text>{{ step }}</text></view>
			</view>
		</view>
		<view v-if="errorText && state !== 'succeeded'" class="error-panel" aria-role="alert"><text class="error-panel__title">这次没有识别成功</text><text>{{ errorText }}</text></view>
		<text class="privacy">照片仅用于鸟种识别；未保存为观测记录的图片将在 24 小时后删除。</text>
	</view>
</template>
<script>
export default {
	name: 'RecognitionPhotoPanel',
	props: {
		imagePath: { type: String, default: '' },
		state: { type: String, default: 'idle' },
		taskId: { type: String, default: '' },
		busy: { type: Boolean, default: false },
		serviceState: { type: String, default: 'checking' },
		serviceMessage: { type: String, default: '' },
		progressText: { type: String, default: '' },
		errorText: { type: String, default: '' }
	},
	emits: ['camera', 'album', 'preview', 'check-service', 'retry'],
	data() {
		return { steps: ['上传', '排队', '识别', '保存'] }
	},
	computed: {
		progressIndex() {
			return { uploading: 0, queued: 1, processing: 2, confirming: 3 }[this.state] || 0
		}
	}
}
</script>
<style scoped>
.recognition-card {
	margin-bottom: 28rpx;
	padding: 28rpx;
}
.preview-shell {
	position: relative;
	width: 100%;
	height: 440rpx;
	margin-bottom: 26rpx;
	overflow: hidden;
	border-radius: 26rpx;
	background: rgba(29, 73, 56, 0.18);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.58) inset,
		0 18rpx 42rpx rgba(15, 42, 31, 0.16);
}
.preview,
.preview-button,
.empty-preview,
.empty-preview__image,
.empty-preview__shade {
	position: absolute;
	top: 0;
	right: 0;
	bottom: 0;
	left: 0;
	width: 100%;
	height: 100%;
}
.preview-button {
	margin: 0;
	padding: 0;
	border-radius: 0;
	background: transparent;
}
.preview-button::after {
	display: none;
}
.preview-badge {
	position: absolute;
	right: 20rpx;
	bottom: 20rpx;
	display: flex;
	height: 52rpx;
	padding: 0 20rpx;
	align-items: center;
	color: #ffffff;
	font-size: 22rpx;
	font-weight: 700;
}
.empty-preview__shade {
	background:
		linear-gradient(180deg, rgba(255, 255, 255, 0.16), rgba(16, 39, 30, 0.5)),
		radial-gradient(circle at 70% 20%, rgba(255, 255, 255, 0.24), transparent 34%);
}
.empty-preview__copy {
	position: absolute;
	right: 28rpx;
	bottom: 28rpx;
	left: 28rpx;
	display: flex;
	min-height: 72rpx;
	padding: 0 28rpx;
	align-items: center;
	justify-content: center;
	color: #ffffff;
	font-size: 27rpx;
	font-weight: 700;
}
.photo-tips {
	display: flex;
	margin: -6rpx 0 24rpx;
	justify-content: space-between;
	color: #53665d;
	font-size: 21rpx;
}
.source-actions {
	display: flex;
	width: 100%;
}
.source-actions__primary,
.source-actions__secondary {
	display: flex;
	width: 0;
	height: 88rpx;
	margin: 0;
	align-items: center;
	justify-content: center;
	flex: 1;
	font-size: 26rpx;
	font-weight: 800;
}
.source-actions__primary {
	box-shadow: 0 16rpx 34rpx rgba(47, 107, 81, 0.28);
}
.source-actions__secondary {
	margin-left: 16rpx;
	color: #244e3e;
}
.retry-button {
	display: flex;
	height: 76rpx;
	margin-top: 16rpx;
	align-items: center;
	justify-content: center;
	color: #244e3e;
	font-size: 26rpx;
	font-weight: 700;
}
.privacy {
	display: block;
	margin-top: 22rpx;
	color: #607069;
	font-size: 22rpx;
	line-height: 1.5;
}
.service-state {
	display: flex;
	min-height: 98rpx;
	padding: 20rpx 22rpx;
	align-items: center;
	border-radius: 22rpx;
	background: rgba(255, 255, 255, 0.5);
}
.service-state--unavailable {
	background: rgba(255, 247, 228, 0.72);
}
.service-state__copy {
	display: flex;
	min-width: 0;
	margin-left: 14rpx;
	flex: 1;
	flex-direction: column;
}
.service-state__title {
	color: #203d31;
	font-size: 25rpx;
	font-weight: 800;
}
.service-state__desc {
	margin-top: 4rpx;
	color: #66776f;
	font-size: 21rpx;
}
.service-state__retry {
	min-width: 132rpx;
	height: 64rpx;
	margin: 0 0 0 16rpx;
	padding: 0 18rpx;
	border-radius: 999rpx;
	background: #2f6b51;
	color: #ffffff;
	font-size: 22rpx;
	font-weight: 800;
}
.progress {
	margin-top: 18rpx;
	padding: 24rpx;
	border-radius: 22rpx;
	background: rgba(255, 255, 255, 0.42);
	color: var(--bd-brand-700, #2f6b51);
	font-weight: 700;
}
.progress__headline {
	display: flex;
	align-items: center;
	justify-content: center;
}
.progress__steps {
	display: flex;
	margin-top: 22rpx;
	justify-content: space-between;
}
.progress__step {
	display: flex;
	align-items: center;
	color: #819089;
	font-size: 20rpx;
}
.progress__dot {
	width: 12rpx;
	height: 12rpx;
	margin-right: 6rpx;
	border-radius: 50%;
	background: #bdc8c2;
}
.progress__step--active,
.progress__step--complete {
	color: #2f6b51;
}
.progress__step--active .progress__dot,
.progress__step--complete .progress__dot {
	background: #2f6b51;
}
.spinner {
	width: 30rpx;
	height: 30rpx;
	margin-right: 16rpx;
	border: 4rpx solid rgba(47, 107, 81, 0.18);
	border-top-color: var(--bd-brand-700, #2f6b51);
	border-radius: 50%;
	animation: spin 1s linear infinite;
}
@keyframes spin {
	to { transform: rotate(360deg); }
}
.error-panel {
	display: flex;
	margin-top: 18rpx;
	padding: 20rpx 22rpx;
	border-radius: 20rpx;
	background: rgba(255, 238, 235, 0.78);
	color: var(--bd-error, #b23f37);
	font-size: 23rpx;
	line-height: 1.45;
	flex-direction: column;
}
.error-panel__title {
	margin-bottom: 4rpx;
	font-weight: 700;
}
</style>
