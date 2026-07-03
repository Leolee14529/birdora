<template>
	<view class="page-shell post-detail-page">
		<AppHeader title="观鸟精选" />
		<LoadingState v-if="loading" />
		<EmptyState v-else-if="!post" title="没有找到这篇内容" text="它可能已经被调整，或暂时无法访问。" />
		<template v-else>
			<ErrorFallback :visible="fromFallback" />
			<view class="post-detail-page__card">
				<image class="post-detail-page__cover" :src="post.coverUrl" mode="widthFix" />
				<view class="post-detail-page__body">
					<text class="post-detail-page__title">{{ post.title }}</text>
					<AuthorMini
						:author-name="post.authorName"
						:avatar-url="post.avatarUrl"
						:show-likes="false"
					/>
					<view class="post-detail-page__tags">
						<TagPill :label="post.speciesName" />
						<TagPill :label="post.locationName" />
						<TagPill :label="post.createdAt" />
					</view>
					<text class="post-detail-page__content">{{ post.content }}</text>
				</view>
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
		}
	}
}
</script>

<style scoped>
.post-detail-page {
	padding-bottom: calc(46rpx + env(safe-area-inset-bottom));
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
</style>
