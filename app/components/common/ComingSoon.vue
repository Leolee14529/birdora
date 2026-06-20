<template>
	<view class="coming-soon">
		<view class="coming-soon__icon">
			<text class="coming-soon__emoji">{{ emoji }}</text>
		</view>
		<text class="coming-soon__title">{{ title }}</text>
	</view>
</template>

<script>
export default {
	name: 'ComingSoon',
	props: {
		title: { type: String, default: '页面正在开发' },
		emoji: { type: String, default: '🐦' }
	}
}
</script>

<style scoped>
.coming-soon {
	display: flex;
	min-height: 60vh;
	flex-direction: column;
	align-items: center;
	justify-content: center;
}

.coming-soon__icon {
	display: flex;
	width: 160rpx;
	height: 160rpx;
	margin-bottom: 36rpx;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: #eef3ef;
}

.coming-soon__emoji {
	font-size: 72rpx;
	line-height: 1;
}

.coming-soon__title {
	font-size: 36rpx;
	font-weight: 700;
	color: #111a16;
}
</style>
