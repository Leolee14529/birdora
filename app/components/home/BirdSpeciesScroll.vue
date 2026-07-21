<template>
	<scroll-view class="bird-scroll" scroll-x :show-scrollbar="false">
		<view class="bird-list">
			<view v-for="bird in birds" :key="bird.id || bird.name" class="bird-card glass-float" hover-class="bird-card--pressed" @click="$emit('select', bird)">
				<image v-if="bird.hasSpeciesPhoto !== false" class="bird-card__image" :src="bird.image" mode="aspectFill" />
				<view v-else class="bird-card__placeholder"><text>B</text></view>
				<view class="bird-card__shade"></view>
				<view class="bird-card__content">
					<text class="bird-card__name">{{ bird.name }}</text>
					<text class="bird-card__latin">{{ bird.latin }}</text>
				</view>
			</view>
		</view>
	</scroll-view>
</template>

<script>
export default {
	name: 'BirdSpeciesScroll',
	props: {
		birds: { type: Array, default: () => [] }
	},
	emits: ['select']
}
</script>

<style scoped>
.bird-scroll {
	width: 100%;
	white-space: nowrap;
}

.bird-list {
	display: flex;
	padding: 10rpx 6rpx 36rpx;
	gap: 22rpx;
}

.bird-card {
	position: relative;
	display: inline-flex;
	width: 216rpx;
	height: 316rpx;
	flex-shrink: 0;
	overflow: hidden;
	border-radius: 26rpx;
}

.bird-card--pressed {
	opacity: 0.88;
}

.bird-card__image,
.bird-card__shade,
.bird-card__placeholder {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.bird-card__placeholder {
	display: flex;
	align-items: center;
	justify-content: center;
	background: linear-gradient(145deg, #244e3e, #6f8f7d);
	color: rgba(255, 255, 255, 0.54);
	font-size: 88rpx;
	font-weight: 850;
}

.bird-card__shade {
	background: linear-gradient(180deg, transparent 40%, rgba(0, 0, 0, 0.75));
}

.bird-card__content {
	position: absolute;
	right: 0;
	bottom: 0;
	left: 0;
	box-sizing: border-box;
	display: flex;
	width: 100%;
	padding: 18rpx;
	flex-direction: column;
	color: #ffffff;
	/* 覆盖 scroll-view 继承下来的 nowrap，恢复卡片内正常排版 */
	white-space: normal;
}

.bird-card__name {
	overflow: hidden;
	font-size: 30rpx;
	font-weight: 650;
	letter-spacing: 1rpx;
	/* 鸟名锁单行，超长用省略号兜底，绝不溢出 */
	white-space: nowrap;
	text-overflow: ellipsis;
}

.bird-card__latin {
	display: -webkit-box;
	margin-top: 8rpx;
	overflow: hidden;
	font-size: 22rpx;
	line-height: 1.3;
	opacity: 0.75;
	/* 学名最多两行，超出省略 */
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
}
</style>
