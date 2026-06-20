<template>
	<view class="page-shell review-page">
		<AppHeader title="复盘管理" action="筛选" @action="openFilter" />

		<ReviewHeroCard :image="images.hero" />
		<ReviewStats :stats="stats" />
		<ReviewTaskPanel :tasks="tasks" @toggle="toggleTask" />

		<view class="section-row">
			<text class="section-heading">复盘记录</text>
		</view>

		<ReviewFilterTabs :tabs="tabs" :value="activeTab" @change="activeTab = $event" />

		<view class="record-list">
			<ReviewRecordCard
				v-for="record in filteredRecords"
				:key="record.id"
				:record="record"
				@open="openRecord"
			/>
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import ReviewFilterTabs from '@/components/assets/ReviewFilterTabs.vue'
import ReviewHeroCard from '@/components/assets/ReviewHeroCard.vue'
import ReviewRecordCard from '@/components/assets/ReviewRecordCard.vue'
import ReviewStats from '@/components/assets/ReviewStats.vue'
import ReviewTaskPanel from '@/components/assets/ReviewTaskPanel.vue'
import { getReviewRecords, getReviewTasks, toggleReviewTask, reviewImages } from '@/common/reviewAssets.js'

export default {
	components: {
		AppHeader,
		ReviewFilterTabs,
		ReviewHeroCard,
		ReviewRecordCard,
		ReviewStats,
		ReviewTaskPanel
	},
	data() {
		return {
			activeTab: '全部',
			images: reviewImages,
			records: [],
			tabs: ['全部', '待复盘', '已确认', '待补充', '已归档'],
			tasks: []
		}
	},
	async onShow() {
		try {
			const [tasks, records] = await Promise.all([getReviewTasks(), getReviewRecords()])
			this.tasks = tasks
			this.records = records
		} catch (error) {
			uni.showToast({ title: error.message || '加载失败', icon: 'none' })
		}
	},
	computed: {
		filteredRecords() {
			if (this.activeTab === '全部') return this.records
			return this.records.filter((record) => record.status === this.activeTab)
		},
		stats() {
			return [
				{ label: '本周复盘', value: String(this.records.length), trend: '+3' },
				{ label: '待整理', value: String(this.records.filter((record) => record.status !== '已确认' && record.status !== '已归档').length), trend: '-2' },
				{ label: '已归档', value: String(this.records.filter((record) => record.status === '已归档').length), trend: '+1' }
			]
		}
	},
	methods: {
		openRecord(record) {
			uni.navigateTo({ url: `/subpackages/assets/review/detail?id=${record.id}` })
		},
		async toggleTask(task) {
			const index = this.tasks.findIndex((item) => item === task || (task.id && item.id === task.id))
			if (index < 0) return
			const previous = this.tasks[index]
			this.tasks.splice(index, 1, { ...task, done: !task.done })
			try {
				const updated = await toggleReviewTask(previous)
				this.tasks.splice(index, 1, updated)
			} catch (error) {
				this.tasks.splice(index, 1, previous)
				uni.showToast({ title: error.message || '更新失败', icon: 'none' })
			}
		},
		openFilter() {
			uni.showActionSheet({
				itemList: this.tabs,
				success: (res) => {
					this.activeTab = this.tabs[res.tapIndex]
				}
			})
		}
	}
}
</script>

<style scoped>
.section-row {
	display: flex;
	margin-top: 34rpx;
	align-items: center;
	justify-content: space-between;
}

.record-list {
	padding-bottom: 24rpx;
}
</style>
