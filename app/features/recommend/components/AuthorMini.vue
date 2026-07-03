<template>
	<view class="author-mini">
		<image class="author-mini__avatar" :src="avatarUrl" mode="aspectFill" />
		<text class="author-mini__name">{{ authorName }}</text>
		<view v-if="showLikes" class="author-mini__likes" @click.stop="$emit('like')">
			<text class="author-mini__heart" :class="{ 'author-mini__heart--active': liked }">♡</text>
			<text>{{ likeCount }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'AuthorMini',
	props: {
		authorName: { type: String, default: 'Birdora 本地精选' },
		avatarUrl: { type: String, default: '/static/birdora/ui-bird-logo.png' },
		likeCount: { type: Number, default: 0 },
		liked: { type: Boolean, default: false },
		showLikes: { type: Boolean, default: true }
	},
	emits: ['like']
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
}

.author-mini__avatar {
	width: 34rpx;
	height: 34rpx;
	flex-shrink: 0;
	border-radius: 50%;
	background: #e5eee8;
}

.author-mini__name {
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
	color: #56635d;
}

.author-mini__heart {
	font-size: 26rpx;
	line-height: 1;
}

.author-mini__heart--active {
	color: #d85f5f;
}
</style>
