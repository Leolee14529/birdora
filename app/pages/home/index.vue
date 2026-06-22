<template>
	<view class="page-shell page-shell--with-dock home-page">
		<HomeHeader :active="currentTab" @change="switchTab" />

		<template v-if="currentTab === 'discover'">
			<view class="home-page__hero">
				<HomeHeroCard />
			</view>

			<view class="home-section">
				<HomeSectionHeader title="热门鸟种" />
				<BirdSpeciesScroll :birds="birds" />
			</view>

			<view class="home-section home-section--after-scroll">
				<HomeSectionHeader title="AI 识鸟" />
				<AiIdentifyCard @select="openRecognition" />
			</view>
		</template>

		<RecommendIndex v-if="currentTab === 'recommend'" embedded />

		<BottomNav active="home" />
	</view>
</template>

<script>
import BottomNav from '@/components/common/BottomNav.vue'
import BirdSpeciesScroll from '@/components/home/BirdSpeciesScroll.vue'
import HomeHeader from '@/components/home/HomeHeader.vue'
import HomeHeroCard from '@/components/home/HomeHeroCard.vue'
import HomeSectionHeader from '@/components/home/HomeSectionHeader.vue'
import AiIdentifyCard from '@/components/home/AiIdentifyCard.vue'
import RecommendIndex from '@/features/recommend/pages/RecommendIndex.vue'
import { fallbackBirds, fetchHotBirds } from '@/common/homeBirds.js'

export default {
	components: {
		BirdSpeciesScroll,
		BottomNav,
		HomeHeader,
		HomeHeroCard,
		HomeSectionHeader,
		AiIdentifyCard,
		RecommendIndex
	},
	data() {
		return {
			currentTab: 'discover',
			birds: fallbackBirds
		}
	},
	onLoad(query) {
		if (query && query.tab === 'recommend') this.currentTab = 'recommend'
		this.loadHotBirds()
	},
	methods: {
		switchTab(tab) {
			this.currentTab = tab
		},
		async loadHotBirds() {
			try {
				const list = await fetchHotBirds()
				if (list.length) this.birds = list
			} catch (e) {
				console.warn('热门鸟种加载失败，用本地兜底:', e.message)
			}
		},
		openRecognition() {
			uni.navigateTo({ url: '/subpackages/recognition/index' })
		}
	}
}
</script>

<style scoped>
.home-page {
	--home-section-gap: 56rpx;
	--home-section-after-scroll-gap: 20rpx;
	--home-heading-content-gap: 20rpx;
	--home-section-title-size: 30rpx;
	--home-section-title-line: 1.35;
	--home-section-title-weight: 700;
	--home-hero-title-size: 40rpx;
	--home-hero-title-line: 1.25;
	--home-hero-title-weight: 700;
	--home-card-title-size: 30rpx;
	--home-card-title-line: 1.3;
	--home-card-title-weight: 700;
	--home-meta-size: 22rpx;
	--home-meta-line: 1.4;
	--home-badge-size: 22rpx;
	--home-badge-line: 1.2;
	--home-badge-weight: 800;
	/* 112rpx Dock + 20rpx bottom offset + 48rpx visual clearance. */
	--home-dock-clearance: 180rpx;
	padding-top: 0;
	padding-bottom: 180rpx;
	padding-bottom: calc(env(safe-area-inset-bottom) + var(--home-dock-clearance, 180rpx));
}

.home-page__hero {
	margin-top: 48rpx;
}

.home-section {
	margin-top: var(--home-section-gap, 56rpx);
}

.home-section--after-scroll {
	/* BirdSpeciesScroll 已含 36rpx 阴影空间，两者合计保持 56rpx 视觉间距。 */
	margin-top: var(--home-section-after-scroll-gap, 20rpx);
}
</style>
