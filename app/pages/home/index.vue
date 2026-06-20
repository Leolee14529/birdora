<template>
	<view class="page-shell home-page">
		<HomeHeader active="discover" />
		<HomeHeroCard />

		<view class="section-row">
			<text class="section-heading">热门鸟种</text>
		</view>
		<BirdSpeciesScroll :birds="birds" />

		<view class="section-row ai-heading">
			<text class="section-heading">AI 识鸟</text>
		</view>
		<AiIdentifyCard @select="openRecognition" />

		<BottomNav active="home" />
	</view>
</template>

<script>
import BottomNav from '@/components/common/BottomNav.vue'
import BirdSpeciesScroll from '@/components/home/BirdSpeciesScroll.vue'
import HomeHeader from '@/components/home/HomeHeader.vue'
import HomeHeroCard from '@/components/home/HomeHeroCard.vue'
import AiIdentifyCard from '@/components/home/AiIdentifyCard.vue'
import { fallbackBirds, fetchHotBirds } from '@/common/homeBirds.js'

export default {
	components: {
		BirdSpeciesScroll,
		BottomNav,
		HomeHeader,
		HomeHeroCard,
		AiIdentifyCard
	},
	data() {
		return {
			birds: fallbackBirds
		}
	},
	onLoad() {
		this.loadHotBirds()
	},
	methods: {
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
	padding-top: 0;
}

.section-row {
	display: flex;
	margin: 62rpx 0 28rpx;
	align-items: center;
	justify-content: space-between;
}

.ai-heading {
	margin: 44rpx 0 18rpx;
}
</style>
