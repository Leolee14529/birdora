<template>
	<view class="page-shell page-shell--with-dock messages-page">
		<view class="coming-soon">
			<view class="coming-soon__icon">
				<text class="coming-soon__emoji">💬</text>
			</view>
			<text class="coming-soon__title">消息功能正在开发</text>
			<text class="coming-soon__desc">敬请期待</text>
		</view>
		<BottomNav active="messages" />
	</view>
</template>

<script>
import BottomNav from '@/components/common/BottomNav.vue'

export default {
	components: { BottomNav }
}
</script>

<style scoped>
.messages-page {
	display: flex;
	min-height: 100vh;
	flex-direction: column;
	align-items: center;
	justify-content: center;
}

.coming-soon {
	display: flex;
	flex-direction: column;
	align-items: center;
	margin-top: -120rpx;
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
	margin-bottom: 16rpx;
	font-size: 36rpx;
	font-weight: 700;
	color: #111a16;
}

.coming-soon__desc {
	font-size: 28rpx;
	color: #8a9690;
}
</style>
