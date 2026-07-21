<template>
	<view class="profile-card glass-card">
		<view class="profile-card__meta">
			<text class="profile-card__kicker">MY BIRDORA</text>
			<view class="profile-card__privacy glass-pill">
				<view class="profile-card__privacy-dot"></view>
				<text>仅自己可见</text>
			</view>
		</view>
		<view class="profile-card__main">
			<view class="profile-card__avatar">
				<image
					class="profile-card__avatar-img"
					:src="avatarSrc"
					mode="aspectFill"
					aria-label="用户头像"
					@error="useFallbackAvatar"
				/>
			</view>
			<view class="profile-card__body">
				<text class="profile-card__name">{{ safeUser.nickname || '观鸟爱好者' }}</text>
				<text class="profile-card__id">观鸟 ID · {{ safeUser.publicId || safeUser.id || '--' }}</text>
				<view class="profile-card__level">
					<text class="profile-card__level-lv">Lv.{{ safeUser.level || 1 }}</text>
					<view class="profile-card__level-divider"></view>
					<text class="profile-card__level-rank">{{ rankText }}</text>
				</view>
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
	data() {
		return {
			avatarFailed: false
		}
	},
	computed: {
		safeUser() {
			return this.user && typeof this.user === 'object' && !Array.isArray(this.user)
				? this.user
				: {}
		},
		avatarSrc() {
			return !this.avatarFailed && this.safeUser.avatarUrl
				? this.safeUser.avatarUrl
				: '/static/birdora/profile-avatar.webp'
		},
		// 后端暂无称号字段，按等级前端粗分一档（接口加字段后改这里即可）
		rankText() {
			const lv = Number(this.safeUser.level) || 1
			if (lv >= 6) return '观鸟达人'
			if (lv >= 3) return '观鸟能手'
			return '观鸟新人'
		}
	},
	watch: {
		user() {
			this.avatarFailed = false
		}
	},
	methods: {
		useFallbackAvatar() {
			this.avatarFailed = true
		}
	}
}
</script>

<style scoped>
.profile-card {
	margin-top: 22rpx;
	padding: 28rpx 30rpx 32rpx;
	overflow: hidden;
}

.profile-card__meta {
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.profile-card__kicker {
	color: #5f8876;
	font-size: 18rpx;
	font-weight: 800;
	letter-spacing: 3rpx;
}

.profile-card__privacy {
	display: inline-flex;
	height: 44rpx;
	padding: 0 15rpx;
	align-items: center;
	color: #315e4d;
	font-size: 19rpx;
	font-weight: 700;
}

.profile-card__privacy-dot {
	width: 10rpx;
	height: 10rpx;
	margin-right: 9rpx;
	border-radius: 50%;
	background: #c5a256;
	box-shadow: 0 0 0 4rpx rgba(197, 162, 86, 0.14);
}

.profile-card__main {
	display: flex;
	margin-top: 24rpx;
	align-items: center;
}

.profile-card__avatar {
	display: flex;
	width: 116rpx;
	height: 116rpx;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 50%;
	background: rgba(49, 94, 77, 0.12);
	box-shadow:
		0 0 0 4rpx rgba(255, 255, 255, 0.72),
		0 12rpx 26rpx rgba(15, 42, 31, 0.2);
}

.profile-card__avatar-img {
	width: 100%;
	height: 100%;
	border-radius: 50%;
}

.profile-card__body {
	display: flex;
	min-width: 0;
	flex: 1;
	flex-direction: column;
	align-items: flex-start;
	padding-left: 26rpx;
}

.profile-card__name {
	max-width: 100%;
	overflow: hidden;
	color: #17352a;
	font-size: 36rpx;
	font-weight: 800;
	letter-spacing: 1rpx;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.profile-card__id {
	max-width: 100%;
	margin-top: 7rpx;
	overflow: hidden;
	color: #607069;
	font-size: 22rpx;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.profile-card__level {
	display: inline-flex;
	align-items: center;
	margin-top: 14rpx;
	padding: 7rpx 15rpx;
	border-radius: 999rpx;
	background: rgba(49, 94, 77, 0.1);
}

.profile-card__level-lv {
	color: #315e4d;
	font-size: 21rpx;
	font-weight: 700;
}

.profile-card__level-divider {
	width: 1rpx;
	height: 18rpx;
	margin: 0 10rpx;
	background: rgba(49, 94, 77, 0.2);
}

.profile-card__level-rank {
	color: #3e745e;
	font-size: 21rpx;
	font-weight: 600;
}
</style>
