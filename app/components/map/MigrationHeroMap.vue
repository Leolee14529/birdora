<template>
	<view class="map-hero">
		<map
			class="map-hero__map"
			:latitude="summary.latitude"
			:longitude="summary.longitude"
			:scale="summary.scale"
			:markers="markers"
			:polyline="polyline"
			:show-location="false"
			:enable-rotate="false"
			:enable-overlooking="false"
		></map>
		<view class="map-hero__caption">
			<text class="map-hero__title">{{ summary.title }}</text>
			<text class="map-hero__subtitle">{{ summary.subtitle }}</text>
			<text class="map-hero__updated">更新于 {{ summary.updatedAt }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'MigrationHeroMap',
	props: {
		summary: { type: Object, required: true },
		routes: { type: Array, default: () => [] }
	},
	computed: {
		// 每条路线的起点摆一个 marker，点击弹出路线名
		markers() {
			return this.routes
				.filter(route => route.points && route.points.length)
				.map(route => {
					const start = route.points[0]
					return {
						id: route.id,
						latitude: start.latitude,
						longitude: start.longitude,
						width: 22,
						height: 22,
						callout: {
							content: route.name,
							color: '#1d4636',
							fontSize: 11,
							borderRadius: 8,
							bgColor: '#ffffff',
							padding: 6,
							display: 'ALWAYS'
						}
					}
				})
		},
		// 每条路线画一段带箭头的折线，颜色沿用数据层定义
		polyline() {
			return this.routes
				.filter(route => route.points && route.points.length > 1)
				.map(route => ({
					points: route.points,
					color: route.color,
					width: 4,
					arrowLine: true
				}))
		}
	}
}
</script>

<style scoped>
.map-hero {
	position: relative;
	margin-top: 22rpx;
	overflow: hidden;
	border-radius: 28rpx;
	background: #dfe9e3;
}

.map-hero__map {
	display: block;
	width: 100%;
	height: 380rpx;
}

.map-hero__caption {
	display: flex;
	flex-direction: column;
	padding: 22rpx 26rpx 24rpx;
	background: #ffffff;
}

.map-hero__title {
	font-size: 32rpx;
	font-weight: 760;
	color: #111a16;
}

.map-hero__subtitle {
	margin-top: 8rpx;
	font-size: 23rpx;
	color: #527566;
}

.map-hero__updated {
	margin-top: 12rpx;
	font-size: 20rpx;
	color: #8a9690;
}
</style>
