<template>
	<view class="user-summary">
		<view class="avatar-wrap">
			<PrivateMediaImage
				class="avatar"
				:src="profile.avatar"
				fallback="/static/birdora/profile-avatar.webp"
				mode="aspectFill"
				aria-label="当前账号头像"
			/>
			<view class="camera-button" @click="$emit('camera')">
				<image class="camera-icon" :src="profile.camera" mode="aspectFit" />
			</view>
		</view>

		<view class="identity">
			<text class="name">{{ profile.name }}</text>
			<text class="level">{{ profile.level }}</text>
			<view class="id-row">
				<text class="id-label">ID:</text>
				<text class="id-value">{{ profile.id }}</text>
			</view>
		</view>
	</view>
</template>

<script>
import PrivateMediaImage from '@/components/common/PrivateMediaImage.vue'

export default {
	name: 'UserSummary',
	components: { PrivateMediaImage },
	props: {
		profile: { type: Object, default: () => ({}) }
	},
	emits: ['camera']
}
</script>

<style scoped>
.user-summary {
	width: 100%;
	min-height: 306rpx;
	display: grid;
	grid-template-columns: 220rpx 1fr;
	column-gap: 38rpx;
	align-items: center;
	padding: 40rpx;
	border-radius: 18rpx;
	background: #ffffff;
	box-shadow: 0 12rpx 38rpx rgba(26, 35, 45, 0.08);
}

.avatar-wrap {
	position: relative;
	width: 200rpx;
	height: 200rpx;
}

.avatar {
	width: 200rpx;
	height: 200rpx;
	display: block;
	border-radius: 50%;
}

.camera-button {
	position: absolute;
	right: -4rpx;
	bottom: 0;
	width: 68rpx;
	height: 68rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	border: 6rpx solid #ffffff;
	border-radius: 50%;
	background: transparent;
}

.camera-icon {
	width: 100%;
	height: 100%;
}

.identity {
	min-width: 0;
	display: flex;
	flex-direction: column;
	align-items: flex-start;
}

.name {
	color: #070707;
	font-size: 38rpx;
	font-weight: 800;
	line-height: 1.15;
}

.level {
	margin-top: 34rpx;
	padding: 10rpx 18rpx;
	border-radius: 12rpx;
	color: #0c6f3b;
	font-size: 28rpx;
	font-weight: 700;
	line-height: 1.1;
	background: #ddf3e8;
}

.id-row {
	display: flex;
	align-items: center;
	gap: 14rpx;
	margin-top: 32rpx;
	color: #4f4f4f;
	font-size: 30rpx;
	line-height: 1.1;
}
</style>
