<template>
	<view class="post-card" @click="$emit('select', post)">
		<image class="post-card__cover" :style="{ height: coverHeight + 'rpx' }" :src="post.coverUrl" mode="aspectFill" />
		<view class="post-card__body">
			<text class="post-card__title">{{ post.title }}</text>
			<view class="post-card__tags">
				<TagPill :label="post.speciesName" />
				<TagPill :label="post.locationName" />
			</view>
			<AuthorMini
				:author-name="post.authorName"
				:avatar-url="post.avatarUrl"
				:like-count="post.likeCount"
				:liked="liked"
				@like="toggleLike"
			/>
		</view>
	</view>
</template>

<script>
import AuthorMini from './AuthorMini.vue'
import TagPill from './TagPill.vue'

export default {
	name: 'PostCard',
	components: { AuthorMini, TagPill },
	props: {
		post: { type: Object, required: true }
	},
	emits: ['select'],
	data() {
		return {
			liked: false
		}
	},
	computed: {
		coverHeight() {
			const ratio = Number(this.post.imageRatio) || 1.2
			return Math.max(260, Math.min(470, Math.round(300 * ratio)))
		}
	},
	methods: {
		toggleLike() {
			// First version only changes local visual state; real likes can be
			// connected later from the page layer without changing this card UI.
			this.liked = !this.liked
			uni.showToast({ title: this.liked ? '已喜欢' : '已取消', icon: 'none' })
		}
	}
}
</script>

<style scoped>
.post-card {
	overflow: hidden;
	border-radius: 20rpx;
	background: rgba(255, 255, 255, 0.84);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.82) inset,
		0 16rpx 34rpx rgba(38, 77, 58, 0.12);
}

.post-card__cover {
	display: block;
	width: 100%;
	background: #dfe9e2;
}

.post-card__body {
	display: flex;
	min-width: 0;
	padding: 16rpx;
	flex-direction: column;
	gap: 12rpx;
	background: rgba(255, 255, 255, 0.9);
}

.post-card__title {
	display: -webkit-box;
	overflow: hidden;
	color: #17231e;
	font-size: 27rpx;
	font-weight: 700;
	line-height: 1.45;
	overflow-wrap: anywhere;
	word-break: break-word;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
}

.post-card__tags {
	display: flex;
	min-width: 0;
	flex-wrap: wrap;
	gap: 8rpx;
}
</style>
