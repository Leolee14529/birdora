<template>
	<view class="bird-card">
		<image
			v-if="bird.image && !imageFailed"
			class="bird-card__image"
			:src="bird.image"
			mode="aspectFill"
			@error="handleImageError"
		/>
		<view v-else class="bird-card__image-fallback">
			<text class="bird-card__fallback-text">暂无图片</text>
		</view>
		<view class="bird-card__shade"></view>
		<view class="bird-card__content">
			<text class="bird-card__name">{{ bird.name }}</text>
			<text v-if="bird.latin" class="bird-card__latin">{{ bird.latin }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'BirdSpeciesCard',
	props: {
		bird: { type: Object, default: () => ({}) }
	},
	data() {
		return { imageFailed: false }
	},
	watch: {
		'bird.image'() {
			this.imageFailed = false
		}
	},
	methods: {
		handleImageError() {
			this.imageFailed = true
		}
	}
}
</script>

<style scoped>
.bird-card {
	position: relative;
	display: inline-flex;
	width: 216rpx;
	height: 316rpx;
	min-width: 0;
	flex-shrink: 0;
	overflow: hidden;
	border-radius: 26rpx;
	background: #527060;
	/* 小型横向卡片使用轻量投影，避免多卡片阴影粘连。 */
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.42) inset,
		0 12rpx 32rpx rgba(24, 54, 43, 0.1);
}

.bird-card__image,
.bird-card__image-fallback,
.bird-card__shade {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.bird-card__image-fallback {
	display: flex;
	align-items: center;
	justify-content: center;
	background: linear-gradient(145deg, #789486, #36594a);
}

.bird-card__fallback-text {
	color: rgba(255, 255, 255, 0.82);
	font-size: var(--home-meta-size, 22rpx);
	line-height: var(--home-meta-line, 1.4);
}

.bird-card__shade {
	background: linear-gradient(180deg, transparent 40%, rgba(0, 0, 0, 0.75));
}

.bird-card__content {
	position: absolute;
	right: 0;
	bottom: 0;
	left: 0;
	display: flex;
	min-width: 0;
	padding: 18rpx;
	flex-direction: column;
	color: #ffffff;
	white-space: normal;
}

.bird-card__name {
	display: -webkit-box;
	min-width: 0;
	overflow: hidden;
	font-size: var(--home-card-title-size, 30rpx);
	font-weight: var(--home-card-title-weight, 700);
	line-height: var(--home-card-title-line, 1.3);
	word-break: break-word;
	overflow-wrap: anywhere;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
}

.bird-card__latin {
	min-width: 0;
	margin-top: 8rpx;
	overflow: hidden;
	color: rgba(255, 255, 255, 0.78);
	font-size: var(--home-meta-size, 22rpx);
	line-height: var(--home-meta-line, 1.4);
	text-overflow: ellipsis;
	white-space: nowrap;
}
</style>
