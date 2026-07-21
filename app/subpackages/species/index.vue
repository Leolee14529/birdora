<template>
	<view class="page-shell species-page">
		<AppHeader title="鸟类百科" left />

		<view class="species-intro">
			<text class="species-intro__kicker">BIRD GUIDE</text>
			<text class="species-intro__title">从名字开始，\n认识身边的鸟</text>
			<text class="species-intro__desc">鸟种资料来自 Birdora 服务器目录，可按中文名或学名搜索。暂无对应照片时显示品牌图标，避免错配鸟种。</text>
		</view>

		<view class="search-bar glass-pill">
			<input v-model="keyword" class="search-bar__input" confirm-type="search" maxlength="80" placeholder="搜索中文名或学名" @confirm="search" />
			<text v-if="keyword" class="search-bar__clear" @click="clearSearch">清除</text>
			<button class="search-bar__button" @click="search">搜索</button>
		</view>

		<view class="result-heading">
			<text>{{ keywordApplied ? '搜索结果' : '鸟种目录' }}</text>
			<text v-if="!loading" class="result-heading__count">{{ total }} 种</text>
		</view>

		<view v-if="loading" class="state-card glass-card">正在读取鸟种目录…</view>
		<view v-else-if="errorText" class="state-card glass-card">
			<text>{{ errorText }}</text>
			<button class="state-card__retry" @click="load">重新加载</button>
		</view>
		<view v-else-if="!items.length" class="state-card glass-card">没有找到匹配的鸟种，试试更短的关键词。</view>
		<view v-else class="species-grid">
			<view v-for="species in items" :key="species.id" class="species-card glass-card" hover-class="glass-pressed" @click="openDetail(species)">
				<view class="species-card__image-shell" :class="{ 'species-card__image-shell--generic': !species.hasSpeciesPhoto }">
					<image v-if="species.hasSpeciesPhoto" class="species-card__image" :src="species.image" mode="aspectFill" />
					<text v-else class="species-card__monogram">B</text>
				</view>
				<view class="species-card__copy">
					<text class="species-card__name">{{ species.name }}</text>
					<text class="species-card__latin">{{ species.latin || '学名待补充' }}</text>
					<text class="species-card__family">{{ species.familyComName || species.orderName || '分类资料待补充' }}</text>
				</view>
				<text class="species-card__open">详情</text>
			</view>
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import { fetchSpeciesList } from '@/common/species.js'

export default {
	components: { AppHeader },
	data() {
		return {
			keyword: '',
			keywordApplied: '',
			items: [],
			total: 0,
			loading: true,
			errorText: ''
		}
	},
	onLoad() {
		this.load()
	},
	methods: {
		async load() {
			this.loading = true
			this.errorText = ''
			try {
				const data = await fetchSpeciesList(this.keywordApplied, 1, 50)
				this.items = data.items
				this.total = data.total
			} catch (error) {
				this.errorText = error.message || '鸟种目录加载失败'
			} finally {
				this.loading = false
			}
		},
		search() {
			this.keywordApplied = this.keyword.trim()
			this.load()
		},
		clearSearch() {
			this.keyword = ''
			this.keywordApplied = ''
			this.load()
		},
		openDetail(species) {
			uni.navigateTo({ url: '/subpackages/species/detail?id=' + species.id })
		}
	}
}
</script>

<style scoped>
.species-page {
	padding-top: calc(var(--status-bar-height) + 22rpx);
}

.species-intro {
	display: flex;
	margin-top: 36rpx;
	flex-direction: column;
}

.species-intro__kicker {
	color: #6f8f7d;
	font-size: 19rpx;
	font-weight: 850;
	letter-spacing: 4rpx;
}

.species-intro__title {
	margin-top: 14rpx;
	color: #17352a;
	font-size: 48rpx;
	font-weight: 850;
	line-height: 1.2;
}

.species-intro__desc {
	width: 570rpx;
	margin-top: 18rpx;
	color: #6f7f77;
	font-size: 23rpx;
	line-height: 1.55;
}

.search-bar {
	display: flex;
	height: 88rpx;
	margin-top: 34rpx;
	padding: 8rpx 10rpx 8rpx 28rpx;
	align-items: center;
}

.search-bar__input {
	min-width: 0;
	height: 70rpx;
	flex: 1;
	color: #17352a;
	font-size: 25rpx;
}

.search-bar__clear {
	padding: 18rpx;
	color: #78877f;
	font-size: 21rpx;
}

.search-bar__button {
	display: flex;
	width: 112rpx;
	height: 68rpx;
	align-items: center;
	justify-content: center;
	border-radius: 999rpx;
	background: #315e4d;
	color: #ffffff;
	font-size: 22rpx;
	font-weight: 800;
}

.result-heading {
	display: flex;
	margin: 42rpx 0 18rpx;
	align-items: center;
	justify-content: space-between;
	color: #17352a;
	font-size: 29rpx;
	font-weight: 800;
}

.result-heading__count {
	color: #71827a;
	font-size: 21rpx;
	font-weight: 650;
}

.state-card {
	display: flex;
	padding: 34rpx;
	flex-direction: column;
	color: #52655b;
	line-height: 1.55;
}

.state-card__retry {
	margin-top: 18rpx;
	color: #315e4d;
	font-weight: 800;
}

.species-grid {
	display: grid;
	gap: 18rpx;
}

.species-card {
	display: flex;
	min-height: 154rpx;
	padding: 17rpx;
	align-items: center;
}

.species-card__image-shell,
.species-card__image {
	width: 120rpx;
	height: 120rpx;
	flex-shrink: 0;
	border-radius: 24rpx;
}

.species-card__image-shell--generic {
	display: flex;
	padding: 26rpx;
	align-items: center;
	justify-content: center;
	background: linear-gradient(145deg, #315e4d, #6f8f7d);
}

.species-card__monogram {
	color: rgba(255, 255, 255, 0.64);
	font-size: 48rpx;
	font-weight: 850;
}

.species-card__copy {
	display: flex;
	min-width: 0;
	margin-left: 22rpx;
	flex: 1;
	flex-direction: column;
}

.species-card__name {
	color: #17352a;
	font-size: 29rpx;
	font-weight: 850;
}

.species-card__latin {
	margin-top: 5rpx;
	overflow: hidden;
	color: #6f7f77;
	font-size: 21rpx;
	font-style: italic;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.species-card__family {
	margin-top: 8rpx;
	color: #8a9891;
	font-size: 19rpx;
}

.species-card__open {
	margin-left: 16rpx;
	color: #315e4d;
	font-size: 21rpx;
	font-weight: 800;
}
</style>
