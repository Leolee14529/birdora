<template>
	<view class="migration-map-card glass-float" hover-class="migration-map-card--pressed" @click="$emit('select')">
		<image class="migration-map-card__image" src="/static/birdora/home-migration-map.jpg" mode="aspectFill" />
		<view class="migration-map-card__overlay">
			<view class="migration-map-card__pin migration-map-card__pin--one"></view>
			<view class="migration-map-card__pin migration-map-card__pin--two"></view>
			<view class="migration-map-card__path migration-map-card__path--one"></view>
			<view class="migration-map-card__path migration-map-card__path--two"></view>
		</view>
		<view class="migration-map-card__footer glass-pill">
			<text>查看迁徙路线</text>
			<image src="/static/birdora/profile/caret-right.svg" mode="aspectFit" aria-hidden="true" />
		</view>
	</view>
</template>

<script>
export default {
	name: 'MigrationMapCard',
	emits: ['select']
}
</script>

<style scoped>
.migration-map-card {
	position: relative;
	width: 100%;
	height: 278rpx;
	overflow: hidden;
	border-radius: 18rpx;
	background: #dfe9e3;
	transition: opacity 120ms ease, transform 120ms ease;
}

.migration-map-card--pressed {
	opacity: 0.82;
	transform: scale(0.99);
}

.migration-map-card__image,
.migration-map-card__overlay {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.migration-map-card__overlay {
	background: linear-gradient(180deg, rgba(255, 255, 255, 0), rgba(16, 39, 30, 0.26));
}

.migration-map-card__pin {
	position: absolute;
	width: 14rpx;
	height: 14rpx;
	border: 4rpx solid #ffffff;
	border-radius: 50%;
	background: #2f7a58;
}

.migration-map-card__pin--one {
	top: 98rpx;
	left: 166rpx;
}

.migration-map-card__pin--two {
	top: 70rpx;
	right: 170rpx;
	background: #3d7bbf;
}

.migration-map-card__path {
	position: absolute;
	height: 4rpx;
	border-radius: 999rpx;
	background: rgba(47, 122, 88, 0.8);
}

.migration-map-card__path--one {
	top: 100rpx;
	left: 190rpx;
	width: 160rpx;
	transform: rotate(-10deg);
}

.migration-map-card__path--two {
	top: 86rpx;
	right: 190rpx;
	width: 135rpx;
	transform: rotate(-18deg);
	background: rgba(61, 123, 191, 0.82);
}

.migration-map-card__footer {
	position: absolute;
	right: 18rpx;
	bottom: 14rpx;
	display: flex;
	align-items: center;
	gap: 8rpx;
	padding: 9rpx 15rpx;
	border-radius: 999rpx;
	color: #1d4636;
	font-size: 23rpx;
	font-weight: 650;
}

.migration-map-card__footer image {
	width: 24rpx;
	height: 24rpx;
}
</style>
