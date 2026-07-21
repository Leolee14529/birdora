<template>
	<view class="action-panel glass-card">
		<view class="action-panel__heading">
			<text>今日行动</text>
		</view>
		<view class="action-panel__grid">
			<view v-for="item in actions" :key="item.key" class="action-card" hover-class="action-card--pressed" @click="$emit('select', item)">
				<image class="action-card__icon" :src="item.icon" mode="aspectFit" aria-hidden="true" />
				<text class="action-card__title">{{ item.title }}</text>
				<text class="action-card__desc">{{ item.desc }}</text>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'HomeActionPanel',
	emits: ['select'],
	data() {
		return {
			actions: [
				{ key: 'device', icon: '/static/birdora/icons/device-mobile.svg', title: '连接设备', desc: '检查眼镜状态' },
				{ key: 'observe', icon: '/static/birdora/icons/binoculars.svg', title: '写日记', desc: '记录鸟种与位置' }
			]
		}
	}
}
</script>

<style scoped>
.action-panel {
	margin-top: 26rpx;
	padding: 26rpx;
}

.action-panel__heading {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 20rpx;
	color: #162720;
	font-size: 29rpx;
	font-weight: 750;
}

.action-panel__grid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 14rpx;
}

.action-card {
	display: flex;
	min-height: 148rpx;
	flex-direction: column;
	justify-content: center;
	padding: 18rpx;
	border-radius: 18rpx;
	background: rgba(52, 92, 76, 0.08);
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.4) inset;
	transition: opacity 0.16s ease-out, transform 0.16s ease-out;
}

.action-card--pressed {
	opacity: 0.82;
	transform: scale(0.98);
}

.action-card__icon {
	width: 36rpx;
	height: 36rpx;
}

.action-card__title {
	margin-top: 12rpx;
	color: #183329;
	font-size: 25rpx;
	font-weight: 700;
}

.action-card__desc {
	margin-top: 7rpx;
	color: #7c8c85;
	font-size: 22rpx;
	line-height: 1.4;
}
</style>
