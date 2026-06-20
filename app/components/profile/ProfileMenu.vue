<template>
	<view class="profile-menu glass-card">
		<view v-for="item in menu" :key="item.label" class="profile-menu__row" hover-class="profile-menu__row--pressed" :hover-stay-time="80" @click="$emit('select', item)">
			<view class="profile-menu__chip">
				<image class="profile-menu__icon" :src="item.icon" mode="aspectFit" />
			</view>
			<text class="profile-menu__label">{{ item.label }}</text>
			<image class="profile-menu__arrow" src="/static/birdora/ui-arrow.png" mode="aspectFit" />
		</view>
	</view>
</template>

<script>
export default {
	name: 'ProfileMenu',
	props: {
		menu: { type: Array, default: () => [] }
	},
	emits: ['select']
}
</script>

<style scoped>
.profile-menu {
	overflow: hidden;
	padding: 6rpx 0;
}

.profile-menu__row {
	display: flex;
	height: 112rpx;
	margin: 0 30rpx;
	align-items: center;
	border-bottom: 1rpx solid rgba(17, 26, 22, 0.06);
}

.profile-menu__row:last-child {
	border-bottom: 0;
}

.profile-menu__row--pressed {
	background: rgba(47, 107, 81, 0.06);
}

.profile-menu__chip {
	display: flex;
	width: 64rpx;
	height: 64rpx;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 18rpx;
	background: rgba(47, 107, 81, 0.1);
}

.profile-menu__icon {
	width: 38rpx;
	height: 38rpx;
}

.profile-menu__label {
	flex: 1;
	padding-left: 24rpx;
	font-size: 31rpx;
	font-weight: 500;
	color: #1d2a24;
}

.profile-menu__arrow {
	width: 24rpx;
	height: 36rpx;
	flex-shrink: 0;
	opacity: 0.4;
}
</style>
