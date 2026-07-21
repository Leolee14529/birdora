<template>
	<view class="page-shell species-page">
		<AppHeader :title="copy.list.title" left />

		<view class="species-intro">
			<text class="species-intro__kicker">{{ copy.list.kicker }}</text>
			<text class="species-intro__title">{{ copy.list.introTitle }}</text>
			<text class="species-intro__desc">{{ copy.list.introDescription }}</text>
		</view>

		<view class="search-bar glass-pill">
			<input v-model="keyword" class="search-bar__input" confirm-type="search" maxlength="80" :placeholder="copy.list.searchPlaceholder" @confirm="search" />
			<text v-if="keyword" class="search-bar__clear" @click="clearSearch">{{ copy.list.clear }}</text>
			<button class="search-bar__button" @click="search">{{ copy.list.search }}</button>
		</view>

		<view class="result-heading">
			<text>{{ keywordApplied ? copy.list.searchResults : copy.list.directory }}</text>
			<text v-if="!loading" class="result-heading__count">{{ format(copy.list.speciesCount, { count: total }) }}</text>
		</view>

		<AsyncStatePanel v-if="loading" state="loading" :title="copy.list.loading" />
		<AsyncStatePanel v-else-if="errorText" state="error" :title="copy.list.loadError" :description="errorText" :action-label="copy.list.retry" @action="reload" />
		<AsyncStatePanel v-else-if="!items.length" state="empty" :title="copy.list.empty" :description="copy.list.emptyHint" />
		<view v-else class="species-grid">
			<view v-for="species in items" :key="species.id" class="species-card glass-card" hover-class="glass-pressed" @click="openDetail(species)">
				<SpeciesImage class="species-card__image-shell" :src="species.image" :fallback-src="species.fallbackImage" :name="species.name" :has-photo="species.hasSpeciesPhoto" />
				<view class="species-card__copy">
					<text class="species-card__name">{{ species.name }}</text>
					<text class="species-card__latin">{{ species.latin || copy.common.missingScientificName }}</text>
					<text class="species-card__family">{{ species.familyComName || species.orderName || copy.list.missingTaxonomy }}</text>
				</view>
				<text class="species-card__open">{{ copy.list.details }}</text>
			</view>
			<button v-if="hasMore" class="load-more glass-pill" :loading="loadingMore" :disabled="loadingMore" @click="loadMore">
				{{ loadingMore ? copy.list.loadingMore : format(copy.list.loadMore, { shown: items.length, total }) }}
			</button>
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import AsyncStatePanel from '@/components/common/AsyncStatePanel.vue'
import SpeciesImage from '@/components/common/SpeciesImage.vue'
import { fetchSpeciesList } from '@/common/species.js'
import { formatCopy, getSpeciesCopy } from '@/common/localization.js'
import { navigate, ROUTES, withQuery } from '@/common/routes.js'

export default {
	components: { AppHeader, AsyncStatePanel, SpeciesImage },
	data() {
		return {
			copy: getSpeciesCopy(),
			keyword: '',
			keywordApplied: '',
			items: [],
			loadingMore: false,
			total: 0,
			page: 0,
			pageSize: 50,
			loading: true,
			errorText: '',
			requestId: 0
		}
	},
	onLoad() { this.load(true) },
	onShow() { this.copy = getSpeciesCopy() },
	onReachBottom() { this.loadMore() },
	computed: {
		hasMore() {
			return this.items.length < this.total
		}
	},
	methods: {
		format: formatCopy,
		async load(reset = true) {
			if (!reset && (this.loading || this.loadingMore || !this.hasMore)) return
			const requestId = reset ? this.requestId + 1 : this.requestId
			const targetPage = reset ? 1 : this.page + 1
			if (reset) {
				this.requestId = requestId
				this.loading = true
				this.loadingMore = false
				this.errorText = ''
			} else {
				this.loadingMore = true
			}
			try {
				const keyword = this.keywordApplied
				const data = await fetchSpeciesList(keyword, targetPage, this.pageSize)
				if (requestId !== this.requestId || keyword !== this.keywordApplied) return
				if (reset) {
					this.items = data.items
				} else {
					const known = new Set(this.items.map((item) => item.id))
					this.items = this.items.concat(data.items.filter((item) => !known.has(item.id)))
				}
				this.page = data.page
				this.total = data.total
			} catch (error) {
				if (requestId !== this.requestId) return
				if (reset) this.errorText = error.message || this.copy.list.loadError
				else uni.showToast({ title: error.message || this.copy.list.loadMoreError, icon: 'none' })
			} finally {
				if (requestId !== this.requestId) return
				if (reset) this.loading = false
				else this.loadingMore = false
			}
		},
		reload() {
			this.load(true)
		},
		loadMore() {
			this.load(false)
		},
		search() {
			this.keywordApplied = this.keyword.trim()
			this.load(true)
		},
		clearSearch() {
			this.keyword = ''
			this.keywordApplied = ''
			this.load(true)
		},
		openDetail(species) {
			navigate(withQuery(ROUTES.SPECIES_DETAIL, { id: species.id }))
		}
	}
}
</script>

<style scoped src="./index.css"></style>
