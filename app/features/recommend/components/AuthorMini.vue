<template>
	<view class="author-mini">
		<image class="author-mini__avatar" :src="avatarUrl" mode="aspectFill" />
		<text class="author-mini__name">{{ authorName }}</text>
		<view v-if="showLikes" class="author-mini__likes" @click.stop="$emit('like')">
			<text class="author-mini__heart" :class="{ 'author-mini__heart--active': liked }">♡</text>
			<text class="author-mini__like-count">{{ displayLikeCount }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'AuthorMini',
	props: {
		authorName: { type: String, default: 'Birdora 用户' },
		avatarUrl: { type: String, default: '/static/birdora/ui-bird-logo.png' },
		likeCount: { type: Number, default: 0 },
		liked: { type: Boolean, default: false },
		showLikes: { type: Boolean, default: true }
	},
	emits: ['like'],
	computed: {
		displayLikeCount() {
			const count = Number(this.likeCount)
			if (!Number.isFinite(count) || count < 0) return '0'
			const normalized = Math.floor(count)
			return normalized >= 1000 ? '999+' : String(normalized)
		}
	}
}
</script>

<style scoped>
.author-mini {
	display: flex;
	min-width: 0;
	align-items: center;
	gap: 10rpx;
	color: #65736c;
	font-size: 22rpx;
	line-height: 1.35;
}

.author-mini__avatar {
	width: 34rpx;
	height: 34rpx;
	flex-shrink: 0;
	border-radius: 50%;
	background: #e5eee8;
}

.author-mini__name {
	min-width: 0;
	overflow: hidden;
	flex: 1;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.author-mini__likes {
	display: inline-flex;
	flex-shrink: 0;
	align-items: center;
	gap: 4rpx;
	margin-left: auto;
	color: #56635d;
}

.author-mini__heart {
	font-size: 26rpx;
	line-height: 1;
}

.author-mini__heart--active {
	color: #d85f5f;
}

.author-mini__like-count {
	min-width: 42rpx;
	text-align: right;
	white-space: nowrap;
}
</style>
