<template>
	<view class="manual-entry glass-card">
		<view class="manual-entry__heading">
			<view class="manual-entry__copy">
				<text class="manual-entry__kicker">PRIVATE FIELD NOTE</text>
				<text class="manual-entry__title">写下今天的观鸟</text>
			</view>
			<view class="manual-entry__privacy" aria-label="此处内容仅自己可见">
				<image class="manual-entry__privacy-icon" src="/static/birdora/icons/lock-key.svg" mode="aspectFit" aria-hidden="true" />
				<text>仅自己可见</text>
			</view>
		</view>
		<text class="manual-entry__desc">用照片、鸟种、时间与地点，留下只属于你的观察。</text>
		<view class="manual-entry__actions">
			<button
				class="manual-entry__primary"
				hover-class="button-hover"
				aria-label="写日记，内容仅自己可见"
				@click="$emit('create')"
			>
				<image class="manual-entry__journal-icon" src="/static/birdora/diary-placeholder.svg" mode="aspectFit" aria-hidden="true" />
				<view class="manual-entry__primary-copy">
					<text class="manual-entry__primary-title">写日记</text>
					<text class="manual-entry__primary-meta">文字与照片</text>
				</view>
				<text class="manual-entry__arrow" aria-hidden="true">›</text>
			</button>
			<button
				class="manual-entry__secondary"
				hover-class="button-hover"
				aria-label="从照片识鸟"
				@click="$emit('recognize')"
			>
				<image class="manual-entry__recognize-icon" src="/static/birdora/icons/binoculars.svg" mode="aspectFit" aria-hidden="true" />
				<text>从照片识鸟</text>
			</button>
		</view>
	</view>
</template>

<script>
export default {
	name: 'ManualDiaryEntryCard',
	emits: ['create', 'recognize']
}
</script>

<style scoped>
.manual-entry {
	margin-top: 24rpx;
	padding: 26rpx;
}

.manual-entry__heading,
.manual-entry__actions {
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.manual-entry__copy {
	display: flex;
	min-width: 0;
	flex-direction: column;
}

.manual-entry__kicker {
	color: var(--bd-accent, #c5a256);
	font-size: 17rpx;
	font-weight: 800;
	letter-spacing: 2rpx;
}

.manual-entry__title {
	margin-top: 6rpx;
	color: var(--bd-brand-900, #17352a);
	font-size: 30rpx;
	font-weight: 800;
}

.manual-entry__privacy {
	display: flex;
	min-height: 44rpx;
	padding: 7rpx 12rpx;
	align-items: center;
	gap: 6rpx;
	flex-shrink: 0;
	border-radius: 12rpx;
	background: rgba(49, 94, 77, 0.1);
	color: var(--bd-brand-700, #315e4d);
	font-size: 18rpx;
	font-weight: 750;
}

.manual-entry__privacy-icon {
	width: 22rpx;
	height: 22rpx;
}

.manual-entry__desc {
	display: block;
	margin-top: 12rpx;
	color: var(--bd-text, #52655b);
	font-size: 21rpx;
	line-height: 1.55;
}

.manual-entry__actions {
	margin-top: 20rpx;
	gap: 14rpx;
}

.manual-entry__primary,
.manual-entry__secondary {
	display: flex;
	min-height: 88rpx;
	align-items: center;
	justify-content: center;
	border-radius: var(--bd-radius-sm, 18rpx);
	font-size: 22rpx;
	font-weight: 800;
}

.manual-entry__primary {
	padding: 10rpx 16rpx 10rpx 12rpx;
	flex: 1.18;
	justify-content: flex-start;
	background: linear-gradient(90deg, var(--bd-brand-600, #3e745e), var(--bd-brand-700, #315e4d));
	box-shadow: var(--bd-shadow-control, 0 8rpx 18rpx rgba(20, 69, 52, 0.22));
	color: #ffffff;
}

.manual-entry__secondary {
	padding: 0 16rpx;
	flex: 1;
	gap: 9rpx;
	background: rgba(255, 255, 252, 0.5);
	box-shadow: 0 0 0 1rpx rgba(49, 94, 77, 0.24) inset;
	color: var(--bd-brand-700, #315e4d);
}

.manual-entry__journal-icon {
	width: 54rpx;
	height: 54rpx;
	flex-shrink: 0;
	border-radius: 14rpx;
}

.manual-entry__primary-copy {
	display: flex;
	min-width: 0;
	margin-left: 12rpx;
	align-items: flex-start;
	flex: 1;
	flex-direction: column;
}

.manual-entry__primary-title {
	font-size: 25rpx;
	font-weight: 800;
}

.manual-entry__primary-meta {
	margin-top: 6rpx;
	color: rgba(255, 255, 255, 0.72);
	font-size: 17rpx;
	font-weight: 500;
}

.manual-entry__arrow {
	margin-left: 6rpx;
	font-size: 36rpx;
	font-weight: 300;
}

.manual-entry__recognize-icon {
	width: 34rpx;
	height: 34rpx;
	flex-shrink: 0;
}

@media screen and (max-width: 360px) {
	.manual-entry { padding: 22rpx; }
	.manual-entry__actions { gap: 10rpx; }
	.manual-entry__primary { padding-right: 12rpx; }
	.manual-entry__journal-icon { width: 48rpx; height: 48rpx; }
	.manual-entry__primary-copy { margin-left: 8rpx; }
	.manual-entry__secondary { padding: 0 10rpx; font-size: 20rpx; }
}
</style>
