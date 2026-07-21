<template>
	<view class="page-shell home-page">
		<HomeHeader />
		<HomeHeroCard @select="openRecognition" />

		<view class="journey glass-card">
			<view v-for="(step, index) in journey" :key="step.title" class="journey__step">
				<text class="journey__number">0{{ index + 1 }}</text>
				<text class="journey__title">{{ step.title }}</text>
				<text class="journey__desc">{{ step.desc }}</text>
			</view>
		</view>

		<view class="section-row">
			<view>
				<text class="section-kicker">BIRD GUIDE</text>
				<text class="section-heading">鸟类百科</text>
			</view>
			<text class="section-link" @click="openSpeciesIndex">查看全部</text>
		</view>
		<BirdSpeciesScroll :birds="birds" @select="openSpecies" />

		<view class="section-row ai-heading">
			<view>
				<text class="section-kicker">IDENTIFY</text>
				<text class="section-heading">从照片认识一只鸟</text>
			</view>
		</view>
		<AiIdentifyCard @select="openRecognition" />

		<view class="diary-card glass-card" hover-class="glass-pressed" @click="openDiary">
			<view class="diary-card__mark">记</view>
			<view class="diary-card__copy">
				<text class="diary-card__title">观鸟日记</text>
				<text class="diary-card__desc">照片、鸟种、地点和笔记，只为自己保存</text>
			</view>
			<text class="diary-card__action">打开</text>
		</view>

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
			birds: fallbackBirds,
			journey: [
				{ title: '识别', desc: '选择鸟类照片' },
				{ title: '核对', desc: '确认候选鸟种' },
				{ title: '记录', desc: '写入私人日记' }
			]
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
		},
		openSpeciesIndex() {
			uni.navigateTo({ url: '/subpackages/species/index' })
		},
		openSpecies(bird) {
			if (!bird || !bird.id) {
				this.openSpeciesIndex()
				return
			}
			uni.navigateTo({ url: '/subpackages/species/detail?id=' + bird.id })
		},
		openDiary() {
			uni.redirectTo({ url: '/pages/diary/index' })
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

.section-row > view {
	display: flex;
	flex-direction: column;
}

.section-kicker {
	margin-bottom: 6rpx;
	color: #6f8f7d;
	font-size: 18rpx;
	font-weight: 800;
	letter-spacing: 3rpx;
}

.section-link {
	padding: 12rpx 0 12rpx 24rpx;
	color: #315e4d;
	font-size: 23rpx;
	font-weight: 700;
}

.ai-heading {
	margin: 44rpx 0 18rpx;
}

.journey {
	display: grid;
	margin-top: -14rpx;
	padding: 26rpx 18rpx;
	grid-template-columns: repeat(3, 1fr);
}

.journey__step {
	position: relative;
	display: flex;
	min-width: 0;
	padding: 0 14rpx;
	flex-direction: column;
}

.journey__step + .journey__step {
	border-left: 1rpx solid rgba(49, 94, 77, 0.14);
}

.journey__number {
	color: #c5a256;
	font-size: 18rpx;
	font-weight: 800;
	letter-spacing: 2rpx;
}

.journey__title {
	margin-top: 8rpx;
	color: #17352a;
	font-size: 25rpx;
	font-weight: 800;
}

.journey__desc {
	margin-top: 6rpx;
	color: #73837b;
	font-size: 19rpx;
	line-height: 1.35;
}

.diary-card {
	display: flex;
	min-height: 142rpx;
	margin-top: 36rpx;
	padding: 26rpx;
	align-items: center;
}

.diary-card__mark {
	display: flex;
	width: 76rpx;
	height: 76rpx;
	align-items: center;
	justify-content: center;
	border-radius: 22rpx;
	background: #315e4d;
	color: #ffffff;
	font-size: 29rpx;
	font-weight: 800;
}

.diary-card__copy {
	display: flex;
	min-width: 0;
	margin-left: 22rpx;
	flex: 1;
	flex-direction: column;
}

.diary-card__title {
	color: #17352a;
	font-size: 29rpx;
	font-weight: 800;
}

.diary-card__desc {
	margin-top: 8rpx;
	color: #71827a;
	font-size: 21rpx;
	line-height: 1.4;
}

.diary-card__action {
	margin-left: 18rpx;
	color: #315e4d;
	font-size: 23rpx;
	font-weight: 800;
}
</style>
