<template>
	<view class="media-grid">
		<view v-for="(image, index) in images" :key="image" class="media-grid__cell">
			<image class="media-grid__img" :src="image" mode="aspectFill" />
			<text class="media-grid__remove" @click="$emit('remove', index)">×</text>
		</view>
		<view v-if="images.length < max" class="media-grid__cell media-grid__add" @click="$emit('add')">
			<text class="media-grid__plus">＋</text>
			<text class="media-grid__add-label">照片或视频</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'PublishMediaGrid',
	props: {
		images: { type: Array, default: () => [] },
		max: { type: Number, default: 9 }
	},
	emits: ['remove', 'add']
}
</script>

<style scoped>
.media-grid {
	display: flex;
	flex-wrap: wrap;
	gap: 22rpx;
	padding: 36rpx 0 8rpx;
	border-top: 1rpx solid #eef1ee;
}

.media-grid__cell {
	position: relative;
	width: calc((100% - 44rpx) / 3);
	height: 196rpx;
}

.media-grid__img {
	width: 100%;
	height: 100%;
	border-radius: 24rpx;
}

.media-grid__remove {
	position: absolute;
	top: 12rpx;
	right: 12rpx;
	display: flex;
	width: 44rpx;
	height: 44rpx;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: rgba(17, 26, 22, 0.62);
	color: #ffffff;
	font-size: 26rpx;
}

.media-grid__add {
	display: flex;
	box-sizing: border-box;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 6rpx;
	border: 2rpx dashed #c9d1cc;
	border-radius: 24rpx;
}

.media-grid__plus {
	color: #3e745e;
	font-size: 52rpx;
	font-weight: 300;
	line-height: 1;
}

.media-grid__add-label {
	color: #8a9690;
	font-size: 22rpx;
}
</style>
