<template>
	<view class="page-shell species-detail">
		<AppHeader title="鸟种资料" left />

		<view v-if="loading" class="state-card glass-card">正在读取鸟种资料…</view>
		<view v-else-if="errorText" class="state-card glass-card">
			<text>{{ errorText }}</text>
			<button class="state-card__retry" @click="load">重新加载</button>
		</view>
		<template v-else-if="species">
			<view class="portrait-card">
				<view v-if="!species.hasSpeciesPhoto" class="portrait-card__generic"></view>
				<image v-if="species.hasSpeciesPhoto" class="portrait-card__image" :src="species.image" mode="aspectFill" />
				<text v-else class="portrait-card__monogram">B</text>
				<view class="portrait-card__shade"></view>
				<view class="portrait-card__copy">
					<text class="portrait-card__kicker">BIRD SPECIES</text>
					<text class="portrait-card__name">{{ species.name }}</text>
					<text class="portrait-card__latin">{{ species.latin || '学名待补充' }}</text>
				</view>
			</view>

			<view class="taxonomy glass-card">
				<view v-for="item in taxonomy" :key="item.label" class="taxonomy__row">
					<text class="taxonomy__label">{{ item.label }}</text>
					<text class="taxonomy__value">{{ item.value || '暂无资料' }}</text>
				</view>
			</view>

			<view class="source-note glass-card">
				<text class="source-note__title">资料说明</text>
				<text class="source-note__desc">当前展示服务器鸟种目录中的分类信息，不补写未经核实的习性、分布或保护等级。</text>
			</view>

			<button class="primary-button identify-button" @click="openRecognition">用照片识别鸟种</button>
		</template>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import { fetchSpeciesDetail } from '@/common/species.js'

export default {
	components: { AppHeader },
	data() {
		return {
			id: '',
			species: null,
			loading: true,
			errorText: ''
		}
	},
	computed: {
		taxonomy() {
			if (!this.species) return []
			return [
				{ label: '中文名', value: this.species.comName },
				{ label: '学名', value: this.species.sciName },
				{ label: '科', value: this.species.familyComName },
				{ label: '目', value: this.species.orderName },
				{ label: '物种编码', value: this.species.speciesCode }
			]
		}
	},
	onLoad(options) {
		this.id = options.id || ''
		this.load()
	},
	methods: {
		async load() {
			if (!this.id) {
				this.loading = false
				this.errorText = '缺少鸟种编号'
				return
			}
			this.loading = true
			this.errorText = ''
			try {
				this.species = await fetchSpeciesDetail(this.id)
			} catch (error) {
				this.errorText = error.message || '鸟种资料加载失败'
			} finally {
				this.loading = false
			}
		},
		openRecognition() {
			uni.navigateTo({ url: '/subpackages/recognition/index' })
		}
	}
}
</script>

<style scoped>
.species-detail {
	padding-top: calc(var(--status-bar-height) + 22rpx);
}

.state-card {
	display: flex;
	margin-top: 28rpx;
	padding: 34rpx;
	flex-direction: column;
	color: #52655b;
}

.state-card__retry {
	margin-top: 18rpx;
	color: #315e4d;
	font-weight: 800;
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
.portrait-card__shade,
.portrait-card__generic {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.portrait-card__generic {
	background: linear-gradient(145deg, #244e3e, #6f8f7d);
}

.portrait-card__monogram {
	position: absolute;
	top: 96rpx;
	right: 0;
	left: 0;
	color: rgba(255, 255, 255, 0.28);
	font-size: 190rpx;
	font-weight: 850;
	text-align: center;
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
}

.portrait-card__latin {
	margin-top: 6rpx;
	font-size: 24rpx;
	font-style: italic;
	opacity: 0.76;
}

.taxonomy {
	margin-top: 30rpx;
	padding: 10rpx 30rpx;
}

.taxonomy__row {
	display: flex;
	min-height: 82rpx;
	align-items: center;
	border-bottom: 1rpx solid rgba(49, 94, 77, 0.12);
	justify-content: space-between;
}

.taxonomy__row:last-child {
	border-bottom: 0;
}

.taxonomy__label {
	color: #72837a;
	font-size: 22rpx;
}

.taxonomy__value {
	max-width: 430rpx;
	color: #17352a;
	font-size: 24rpx;
	font-weight: 750;
	text-align: right;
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
