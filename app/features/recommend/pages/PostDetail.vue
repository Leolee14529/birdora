<template>
	<view class="page-shell post-detail-page">
		<AppHeader title="观鸟笔记" />
		<LoadingState v-if="loading" />
		<EmptyState v-else-if="!post" title="没有找到这篇笔记" text="它可能已经被移除，或暂时无法访问。" />
		<template v-else>
			<ErrorFallback :visible="fromFallback" />
			<view class="post-detail-page__card">
				<image class="post-detail-page__cover" :src="post.coverUrl" mode="widthFix" />
				<view class="post-detail-page__body">
					<text class="post-detail-page__title">{{ post.title }}</text>
					<AuthorMini
						:author-name="post.authorName"
						:avatar-url="post.avatarUrl"
						:like-count="post.likeCount"
						:liked="liked"
						@like="toggleLike"
					/>
					<view class="post-detail-page__tags">
						<TagPill :label="post.speciesName" />
						<TagPill :label="post.locationName" />
						<TagPill :label="post.createdAt" />
					</view>
					<text class="post-detail-page__content">{{ post.content }}</text>
				</view>
			</view>
			<view class="post-detail-page__actions glass-pill">
				<button class="post-detail-page__action" @click="toggleLike">{{ liked ? '已喜欢' : '喜欢' }}</button>
				<button class="post-detail-page__action" @click="saveDraft">收藏</button>
			</view>
		</template>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import AuthorMini from '../components/AuthorMini.vue'
import EmptyState from '../components/EmptyState.vue'
import ErrorFallback from '../components/ErrorFallback.vue'
import LoadingState from '../components/LoadingState.vue'
import TagPill from '../components/TagPill.vue'
import { fetchPostDetail } from '../model/postRepository.js'

export default {
	name: 'PostDetail',
	components: {
		AppHeader,
		AuthorMini,
		EmptyState,
		ErrorFallback,
		LoadingState,
		TagPill
	},
	props: {
		postId: { type: String, default: '' }
	},
	data() {
		return {
			loading: false,
			fromFallback: false,
			liked: false,
			post: null
		}
	},
	watch: {
		postId: {
			immediate: true,
			handler(id) {
				if (id) this.loadPost(id)
			}
		}
	},
	methods: {
		async loadPost(id) {
			this.loading = true
			try {
				const result = await fetchPostDetail(id)
				this.post = result.post
				this.fromFallback = result.fromFallback
			} finally {
				this.loading = false
			}
		},
		toggleLike() {
			// First version only stores visual feedback locally. Real write APIs
			// should be added in recommendApi.js later, then called from here.
			this.liked = !this.liked
			uni.showToast({ title: this.liked ? '已喜欢' : '已取消', icon: 'none' })
		},
		saveDraft() {
			uni.showToast({ title: '收藏功能待接入', icon: 'none' })
		}
	}
}
</script>

<style scoped>
.post-detail-page {
	--detail-action-height: 94rpx;
	--detail-action-bottom-offset: 24rpx;
	--detail-action-clearance: 28rpx;
	padding-bottom: calc(var(--detail-action-height) + var(--detail-action-bottom-offset) + var(--detail-action-clearance) + constant(safe-area-inset-bottom));
	padding-bottom: calc(var(--detail-action-height) + var(--detail-action-bottom-offset) + var(--detail-action-clearance) + env(safe-area-inset-bottom));
}

.post-detail-page__card {
	overflow: hidden;
	margin-top: 24rpx;
	border-radius: 22rpx;
	background: rgba(255, 255, 255, 0.82);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.72) inset,
		0 18rpx 42rpx rgba(38, 77, 58, 0.14);
}

.post-detail-page__cover {
	display: block;
	width: 100%;
	background: #dfe9e2;
}

.post-detail-page__body {
	display: flex;
	padding: 26rpx;
	flex-direction: column;
	gap: 20rpx;
}

.post-detail-page__title {
	color: #17231e;
	font-size: 38rpx;
	font-weight: 850;
	line-height: 1.28;
}

.post-detail-page__tags {
	display: flex;
	flex-wrap: wrap;
	gap: 10rpx;
}

.post-detail-page__content {
	color: #2c3a34;
	font-size: 29rpx;
	line-height: 1.75;
}

.post-detail-page__actions {
	position: fixed;
	right: 28rpx;
	bottom: calc(constant(safe-area-inset-bottom) + var(--detail-action-bottom-offset));
	bottom: calc(env(safe-area-inset-bottom) + var(--detail-action-bottom-offset));
	left: 28rpx;
	z-index: 10;
	display: grid;
	height: var(--detail-action-height);
	grid-template-columns: 1fr 1fr;
	padding: 10rpx;
	gap: 10rpx;
}

.post-detail-page__action {
	display: flex;
	align-items: center;
	justify-content: center;
	border-radius: 999rpx;
	color: #2f5e4d;
	font-size: 28rpx;
	font-weight: 800;
}

.post-detail-page__action:first-child {
	background: rgba(57, 116, 91, 0.12);
}
</style>
