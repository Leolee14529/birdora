<template>
	<view class="profile-card glass-card">
		<view class="profile-card__avatar">
			<image
				v-if="safeUser.avatarUrl"
				class="profile-card__avatar-img"
				:src="safeUser.avatarUrl"
				mode="aspectFill"
			/>
			<text v-else class="profile-card__avatar-emoji">🐦</text>
		</view>
		<view class="profile-card__body">
			<text class="profile-card__name">{{ safeUser.nickname || '观鸟爱好者' }}</text>
			<text class="profile-card__id">ID {{ safeUser.publicId || safeUser.id || '--' }}</text>
			<view class="profile-card__level">
				<text class="profile-card__level-lv">Lv.{{ safeUser.level || 1 }}</text>
				<text class="profile-card__level-rank">{{ rankText }}</text>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'ProfileSummaryCard',
	props: {
		user: {
			type: Object,
			default: () => ({})
		}
	},
	computed: {
		safeUser() {
			return this.user && typeof this.user === 'object' && !Array.isArray(this.user)
				? this.user
				: {}
		},
		// 后端暂无称号字段，按等级前端粗分一档（接口加字段后改这里即可）
		rankText() {
			const lv = Number(this.safeUser.level) || 1
			if (lv >= 6) return '观鸟达人'
			if (lv >= 3) return '观鸟能手'
			return '观鸟新人'
		}
	}
}
</script>

<style scoped>
.profile-card {
	display: flex;
	margin: 24rpx 0 32rpx;
	padding: 36rpx 34rpx;
	align-items: center;
}

.profile-card__avatar {
	display: flex;
	width: 128rpx;
	height: 128rpx;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: linear-gradient(135deg, #3e745e, #2f6b51);
	box-shadow:
		0 0 0 4rpx rgba(255, 255, 255, 0.6),
		0 10rpx 24rpx rgba(15, 42, 31, 0.28);
}

.profile-card__avatar-emoji {
	font-size: 60rpx;
	line-height: 1;
}

.profile-card__avatar-img {
	width: 100%;
	height: 100%;
	border-radius: 50%;
}

.profile-card__body {
	display: flex;
	flex: 1;
	flex-direction: column;
	align-items: flex-start;
	padding: 0 28rpx;
	gap: 10rpx;
}

.profile-card__name {
	font-size: 38rpx;
	font-weight: 700;
	color: #111a16;
	letter-spacing: 1rpx;
}

.profile-card__id {
	font-size: 24rpx;
	color: #8a9690;
}

.profile-card__level {
	display: inline-flex;
	align-items: center;
	gap: 8rpx;
	margin-top: 4rpx;
	padding: 6rpx 18rpx;
	border-radius: 999rpx;
	background: rgba(47, 107, 81, 0.12);
}

.profile-card__level-lv {
	font-size: 24rpx;
	font-weight: 700;
	color: #2f6b51;
}

.profile-card__level-rank {
	font-size: 24rpx;
	color: #3e745e;
}

</style>
