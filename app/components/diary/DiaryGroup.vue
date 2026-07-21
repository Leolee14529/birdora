<template>
	<view class="diary-group">
		<view class="diary-group__heading">
			<view class="diary-group__date">
				<view class="diary-group__dot"></view>
				<text>{{ group.title }}</text>
			</view>
			<text class="diary-group__count">{{ group.records.length }} 条私人记录</text>
		</view>

		<view class="diary-masonry">
			<view v-for="(column, columnIndex) in columns" :key="'diary-column-' + columnIndex" class="diary-masonry__column">
				<button
					v-for="item in column"
					:key="item.record.id"
					class="diary-card"
					hover-class="diary-card--pressed"
					hover-start-time="30"
					:aria-label="cardAriaLabel(item.record)"
					@click="$emit('select', item.record)"
				>
					<PrivateMediaImage
						v-if="item.hasPhoto"
						class="diary-card__media"
						:class="{ 'diary-card__media--tall': item.tall }"
						:src="item.record.image"
						:aria-label="item.record.name + '的私人观鸟照片'"
					/>
					<view v-else class="diary-card__placeholder" :class="{ 'diary-card__media--tall': item.tall }">
						<image class="diary-card__placeholder-icon" src="/static/birdora/diary-placeholder.svg" mode="aspectFit" aria-hidden="true" />
						<text class="diary-card__placeholder-label">无照片 · 文字记录</text>
					</view>

					<view class="diary-card__body">
						<view class="diary-card__title-row">
							<text class="diary-card__name">{{ item.record.name }}</text>
							<text class="diary-card__status" :class="{ 'diary-card__status--pending': !item.record.confirmed }">
								{{ item.record.confirmed ? '已确认' : '待确认' }}
							</text>
						</view>
						<text v-if="item.record.latin" class="diary-card__latin">{{ item.record.latin }}</text>
						<text v-if="item.note" class="diary-card__note">{{ item.note }}</text>
						<view class="diary-card__meta">
							<text class="diary-card__time">{{ item.record.time }}</text>
							<view class="diary-card__divider"></view>
							<text class="diary-card__location">{{ item.record.location }}</text>
						</view>
					</view>
				</button>
			</view>
		</view>
	</view>
</template>

<script>
import PrivateMediaImage from '@/components/common/PrivateMediaImage.vue'

const PLACEHOLDER_IMAGE = '/static/birdora/diary-placeholder.svg'

export default {
	name: 'DiaryGroup',
	components: { PrivateMediaImage },
	props: {
		group: { type: Object, required: true }
	},
	emits: ['select'],
	computed: {
		columns() {
			const columns = [[], []]
			const heights = [0, 0]
			;(this.group.records || []).forEach((record, index) => {
				const tall = index % 4 === 0 || index % 4 === 3
				const note = this.noteSummary(record.note)
				const item = { record, tall, note, hasPhoto: this.hasPhoto(record) }
				const columnIndex = heights[0] <= heights[1] ? 0 : 1
				columns[columnIndex].push(item)
				heights[columnIndex] += (tall ? 440 : 370) + (note ? 64 : 0) + (record.latin ? 32 : 0)
			})
			return columns
		}
	},
	methods: {
		hasPhoto(record) {
			const source = String(record.image || '').trim()
			return Boolean(source && !source.includes(PLACEHOLDER_IMAGE))
		},
		noteSummary(note) {
			return String(note || '').replace(/\s+/g, ' ').trim()
		},
		cardAriaLabel(record) {
			const status = record.confirmed ? '已确认' : '待确认'
			return `${record.name}，${status}，${record.time}，${record.location}`
		}
	}
}
</script>

<style scoped>
.diary-group { margin-top: 34rpx; }

.diary-group__heading,
.diary-group__date {
	display: flex;
	align-items: center;
}

.diary-group__heading {
	margin-bottom: 16rpx;
	justify-content: space-between;
	color: var(--bd-brand-900, #17352a);
	font-size: 24rpx;
	font-weight: 800;
}

.diary-group__date { gap: 12rpx; }

.diary-group__dot {
	width: 10rpx;
	height: 10rpx;
	border-radius: 50%;
	background: var(--bd-accent, #c5a256);
}

.diary-group__count {
	color: var(--bd-text-muted, #71827a);
	font-size: 19rpx;
	font-weight: 500;
}

.diary-masonry {
	display: flex;
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
	gap: 16rpx;
	align-items: start;
}

.diary-masonry__column {
	display: flex;
	min-width: 0;
	flex: 1;
	flex-direction: column;
	gap: 16rpx;
}

.diary-card {
	display: flex;
	width: 100%;
	overflow: hidden;
	flex-direction: column;
	border-radius: 24rpx;
	background: rgba(255, 255, 255, 0.84);
	box-shadow: 0 12rpx 30rpx rgba(15, 42, 31, 0.13), 0 0 0 1rpx rgba(255, 255, 255, 0.78) inset;
	color: var(--bd-text-strong, #13251d);
	line-height: 1.4;
	text-align: left;
	transition: opacity 160ms ease-out, transform 160ms ease-out;
}

.diary-card--pressed {
	opacity: 0.9;
	transform: scale(0.985);
}

.diary-card__media,
.diary-card__placeholder {
	display: flex;
	width: 100%;
	height: 222rpx;
	flex-shrink: 0;
}

.diary-card__media--tall { height: 286rpx; }

.diary-card__placeholder {
	align-items: center;
	flex-direction: column;
	justify-content: center;
	background: linear-gradient(145deg, #eef5f0, #dce8df);
}

.diary-card__placeholder-icon {
	width: 76rpx;
	height: 76rpx;
	opacity: 0.68;
}

.diary-card__placeholder-label {
	margin-top: 10rpx;
	color: var(--bd-brand-700, #315e4d);
	font-size: 18rpx;
	font-weight: 700;
}

.diary-card__body {
	display: flex;
	min-width: 0;
	padding: 18rpx;
	flex-direction: column;
}

.diary-card__title-row {
	display: flex;
	min-width: 0;
	align-items: flex-start;
	gap: 8rpx;
}

.diary-card__name {
	display: -webkit-box;
	min-width: 0;
	overflow: hidden;
	flex: 1;
	color: var(--bd-brand-900, #17352a);
	font-size: 26rpx;
	font-weight: 800;
	line-height: 1.35;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
}

.diary-card__status {
	padding: 5rpx 8rpx;
	flex-shrink: 0;
	border-radius: 8rpx;
	background: rgba(49, 94, 77, 0.12);
	color: var(--bd-brand-700, #315e4d);
	font-size: 17rpx;
	font-weight: 700;
	white-space: nowrap;
}

.diary-card__status--pending {
	background: rgba(197, 162, 86, 0.16);
	color: #7b5d20;
}

.diary-card__latin {
	margin-top: 5rpx;
	overflow: hidden;
	color: var(--bd-text-muted, #71827a);
	font-family: var(--bd-font-editorial-serif, Georgia, serif);
	font-size: 18rpx;
	font-style: italic;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.diary-card__note {
	display: -webkit-box;
	margin-top: 12rpx;
	overflow: hidden;
	color: var(--bd-text, #52655b);
	font-size: 21rpx;
	line-height: 1.48;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
}

.diary-card__meta {
	display: flex;
	min-width: 0;
	margin-top: 14rpx;
	padding-top: 12rpx;
	align-items: center;
	border-top: 1rpx solid rgba(49, 94, 77, 0.1);
	color: var(--bd-text-muted, #71827a);
	font-size: 18rpx;
}

.diary-card__time { flex-shrink: 0; }

.diary-card__divider {
	width: 5rpx;
	height: 5rpx;
	margin: 0 8rpx;
	flex-shrink: 0;
	border-radius: 50%;
	background: var(--bd-accent, #c5a256);
}

.diary-card__location {
	min-width: 0;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

@media screen and (max-width: 360px) {
	.diary-masonry,
	.diary-masonry__column { gap: 12rpx; }
	.diary-card__media,
	.diary-card__placeholder { height: 204rpx; }
	.diary-card__media--tall { height: 258rpx; }
	.diary-card__body { padding: 14rpx; }
	.diary-card__name { font-size: 24rpx; }
}
</style>
