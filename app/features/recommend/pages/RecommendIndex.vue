<template>
	<view :class="embedded ? 'recommend-panel' : 'page-shell page-shell--with-dock recommend-page'">
		<HomeHeader v-if="!embedded" active="recommend" @change="switchTab" />
		<view class="recommend-page__intro">
			<text class="recommend-page__title">推荐</text>
			<text class="recommend-page__subtitle">看看今天鸟友们记录了什么</text>
		</view>

		<LoadingState v-if="loading" />
		<template v-else>
			<ErrorFallback :visible="fromFallback" />
			<PostWaterfall v-if="posts.length" :posts="posts" @select="openPost" />
			<EmptyState v-else />
		</template>

		<BottomNav v-if="!embedded" active="home" />
	</view>
</template>

<script>
import BottomNav from '@/components/common/BottomNav.vue'
import HomeHeader from '@/components/home/HomeHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import ErrorFallback from '../components/ErrorFallback.vue'
import LoadingState from '../components/LoadingState.vue'
import PostWaterfall from '../components/PostWaterfall.vue'
import { fetchRecommendPosts } from '../model/postRepository.js'

export default {
	name: 'RecommendIndex',
	components: {
		BottomNav,
		EmptyState,
		ErrorFallback,
		HomeHeader,
		LoadingState,
		PostWaterfall
	},
	props: {
		embedded: { type: Boolean, default: false }
	},
	data() {
		return {
			loading: true,
			fromFallback: false,
			posts: []
		}
	},
	mounted() {
		this.loadPosts()
	},
	methods: {
		switchTab(tab) {
			if (tab !== 'discover') return
			uni.redirectTo({
				url: '/pages/home/index',
				animationType: 'none',
				animationDuration: 0
			})
		},
		async loadPosts() {
			this.loading = true
			try {
				const result = await fetchRecommendPosts({ page: 1, size: 20 })
				this.posts = result.posts
				this.fromFallback = result.fromFallback
			} finally {
				this.loading = false
			}
		},
		openPost(post) {
			uni.navigateTo({ url: `/pages/recommend/detail?id=${encodeURIComponent(post.id)}` })
		}
	}
}
</script>

<style scoped>
.recommend-page {
	padding-top: 0;
}

.recommend-page__intro {
	display: flex;
	margin: 46rpx 0 12rpx;
	flex-direction: column;
	gap: 8rpx;
}

.recommend-page__title {
	color: #17231e;
	font-size: 44rpx;
	font-weight: 850;
	line-height: 1.1;
}

.recommend-page__subtitle {
	color: #6f7f77;
	font-size: 26rpx;
}
</style>
