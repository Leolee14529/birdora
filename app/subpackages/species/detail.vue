<template>
	<view class="page-shell species-detail">
		<AppHeader :title="copy.detail.title" left />

		<AsyncStatePanel v-if="loading" class="detail-state" state="loading" :title="copy.detail.loading" />
		<AsyncStatePanel v-else-if="errorText" class="detail-state" state="error" :title="copy.detail.loadError" :description="errorText" :action-label="copy.detail.retry" @action="load" />
		<template v-else-if="species">
			<view class="portrait-card">
				<SpeciesImage class="portrait-card__image" :src="species.image" :fallback-src="species.fallbackImage" :name="species.name" :has-photo="species.hasSpeciesPhoto" @state-change="handlePhotoState" />
				<view class="portrait-card__shade"></view>
				<view class="portrait-card__copy">
					<text class="portrait-card__kicker">{{ copy.detail.kicker }}</text>
					<text class="portrait-card__name">{{ species.name }}</text>
					<text class="portrait-card__latin">{{ species.latin || copy.common.missingScientificName }}</text>
				</view>
			</view>
			<view
				v-if="photoImageState === 'primary' && species.hasRemotePhoto && species.imageAttribution && (species.imageAttribution.author || species.imageAttribution.sourceUrl || species.imageAttribution.licenseCode || species.imageAttribution.licenseUrl)"
				class="image-credit glass-card"
			>
				<text class="image-credit__title">{{ copy.detail.imageCreditTitle }}</text>
				<text v-if="species.imageAttribution.author" class="image-credit__item">{{ copy.detail.imageAuthor }} · {{ species.imageAttribution.author }}</text>
				<text v-if="species.imageAttribution.sourceUrl" class="image-credit__item">{{ copy.detail.imageSource }} · {{ species.imageAttribution.sourceUrl }}</text>
				<text v-if="species.imageAttribution.licenseCode" class="image-credit__item">{{ copy.detail.imageLicense }} · {{ species.imageAttribution.licenseCode }}</text>
				<text v-if="species.imageAttribution.licenseUrl" class="image-credit__item">{{ copy.detail.imageLicenseUrl }} · {{ species.imageAttribution.licenseUrl }}</text>
			</view>

			<view class="taxonomy glass-card">
				<view class="taxonomy__row">
					<text class="taxonomy__label">{{ copy.detail.taxonomy.commonName }}</text>
					<text class="taxonomy__value">{{ species.comName || copy.common.missingValue }}</text>
				</view>
				<view class="taxonomy__row">
					<text class="taxonomy__label">{{ copy.detail.taxonomy.scientificName }}</text>
					<text class="taxonomy__value taxonomy__value--latin">{{ species.sciName || copy.common.missingValue }}</text>
				</view>
				<view class="taxonomy__row">
					<text class="taxonomy__label">{{ copy.detail.taxonomy.family }}</text>
					<text class="taxonomy__value">{{ species.familyComName || copy.common.missingValue }}</text>
				</view>
				<view class="taxonomy__row">
					<text class="taxonomy__label">{{ copy.detail.taxonomy.order }}</text>
					<text class="taxonomy__value">{{ species.orderName || copy.common.missingValue }}</text>
				</view>
				<view class="taxonomy__row">
					<text class="taxonomy__label">{{ copy.detail.taxonomy.speciesCode }}</text>
					<text class="taxonomy__value">{{ species.speciesCode || copy.common.missingValue }}</text>
				</view>
			</view>

			<view class="source-note glass-card">
				<text class="source-note__title">{{ copy.detail.sourceTitle }}</text>
				<text class="source-note__desc">{{ copy.detail.sourceDescription }}</text>
			</view>

			<button class="primary-button identify-button" @click="openRecognition">{{ copy.detail.identify }}</button>
		</template>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import AsyncStatePanel from '@/components/common/AsyncStatePanel.vue'
import SpeciesImage from '@/components/common/SpeciesImage.vue'
import { fetchSpeciesDetail } from '@/common/species.js'
import { getSpeciesCopy } from '@/common/localization.js'
import { ROUTES, switchPrimary } from '@/common/routes.js'

export default {
	components: { AppHeader, AsyncStatePanel, SpeciesImage },
	data() {
		return {
			copy: getSpeciesCopy(),
			id: '',
			species: null,
			loading: true,
			errorText: '',
			photoImageState: 'loading'
		}
	},
	onLoad(options) {
		this.id = options.id || ''
		this.load()
	},
	onReady() {
		uni.pageScrollTo({ scrollTop: 0, duration: 0 })
	},
	onShow() {
		this.copy = getSpeciesCopy()
	},
	methods: {
		resetScroll() {
			uni.pageScrollTo({ scrollTop: 0, duration: 0 })
		},
		async load() {
			if (!this.id) {
				this.loading = false
				this.errorText = this.copy.detail.missingId
				return
			}
			this.loading = true
			this.errorText = ''
			this.photoImageState = 'loading'
			try {
				this.species = await fetchSpeciesDetail(this.id)
			} catch (error) {
				this.errorText = error.message || this.copy.detail.loadError
			} finally {
				this.loading = false
				this.$nextTick(() => this.resetScroll())
			}
		},
		handlePhotoState(state) {
			this.photoImageState = state
		},
		openRecognition() {
			switchPrimary(ROUTES.RECOGNITION)
		}
	}
}
</script>

<style scoped>
.species-detail {
	padding-top: calc(var(--status-bar-height) + 22rpx);
}

.detail-state {
	margin-top: 28rpx;
}

.portrait-card {
	position: relative;
	height: 520rpx;
	margin-top: 22rpx;
	overflow: hidden;
	border-radius: 32rpx;
	box-shadow: 0 28rpx 54rpx rgba(15, 42, 31, 0.3);
}

.portrait-card__image,
.portrait-card__shade {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.portrait-card__shade {
	background: linear-gradient(180deg, transparent 32%, rgba(8, 27, 19, 0.86));
}

.portrait-card__copy {
	position: absolute;
	right: 40rpx;
	bottom: 38rpx;
	left: 40rpx;
	display: flex;
	flex-direction: column;
	color: #ffffff;
}

.portrait-card__kicker {
	font-size: 18rpx;
	font-weight: 800;
	letter-spacing: 4rpx;
	opacity: 0.72;
}

.portrait-card__name {
	margin-top: 10rpx;
	font-size: 46rpx;
	font-weight: 850;
	line-height: 1.16;
}

.portrait-card__latin {
	margin-top: 6rpx;
	font-family: var(--bd-font-editorial-serif, Georgia, "Times New Roman", serif);
	font-size: 24rpx;
	font-style: italic;
	font-weight: 400;
	letter-spacing: 0.3rpx;
	line-height: 1.35;
	opacity: 0.76;
}

.image-credit {
	display: flex;
	margin-top: 18rpx;
	padding: 20rpx 24rpx;
	gap: 8rpx;
	flex-direction: column;
}

.image-credit__title {
	color: #315e4d;
	font-size: 21rpx;
	font-weight: 800;
}

.image-credit__item {
	color: #71827a;
	font-size: 20rpx;
	line-height: 1.45;
	overflow-wrap: anywhere;
	word-break: break-all;
}

.taxonomy {
	margin-top: 30rpx;
	padding: 10rpx 30rpx;
}

.taxonomy__row {
	display: flex;
	min-height: 82rpx;
	gap: 24rpx;
	align-items: center;
	border-bottom: 1rpx solid rgba(49, 94, 77, 0.12);
	justify-content: space-between;
}

.taxonomy__row:last-child {
	border-bottom: 0;
}

.taxonomy__label {
	width: 190rpx;
	flex-shrink: 0;
	color: #72837a;
	font-size: 22rpx;
}

.taxonomy__value {
	min-width: 0;
	flex: 1;
	color: #17352a;
	font-size: 24rpx;
	font-weight: 750;
	line-height: 1.35;
	overflow-wrap: anywhere;
	text-align: right;
}

.taxonomy__value--latin {
	font-family: var(--bd-font-editorial-serif, Georgia, "Times New Roman", serif);
	font-style: italic;
	font-weight: 400;
	letter-spacing: 0.2rpx;
}

.source-note {
	display: flex;
	margin-top: 24rpx;
	padding: 28rpx;
	flex-direction: column;
}

.source-note__title {
	color: #315e4d;
	font-size: 23rpx;
	font-weight: 800;
}

.source-note__desc {
	margin-top: 10rpx;
	color: #71827a;
	font-size: 22rpx;
	line-height: 1.6;
}

.identify-button {
	margin-top: 28rpx;
}
</style>
