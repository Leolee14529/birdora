<template>
	<view class="page-shell review-page">
		<AppHeader title="复盘管理" action="筛选" @action="openFilter" />

		<AsyncStatePanel
			v-if="!loggedIn"
			class="review-state"
			state="empty"
			title="登录后使用复盘管理"
			description="复盘内容仅属于当前账号，不会展示其他人的记录。"
			action-label="去登录"
			@action="openLogin"
		/>
		<template v-else>
			<ReviewHeroCard :image="images.hero" />
			<AsyncStatePanel v-if="loading" class="review-state" state="loading" title="正在读取复盘数据…" />
			<AsyncStatePanel v-else-if="errorText" class="review-state" state="error" title="复盘数据加载失败" :description="errorText" action-label="重新加载" @action="load" />
			<template v-else>
				<ReviewStats :stats="stats" />
				<ReviewTaskPanel v-if="tasks.length" :tasks="tasks" @toggle="toggleTask" />

				<view class="section-row">
					<text class="section-heading">复盘记录</text>
				</view>

				<ReviewFilterTabs :tabs="tabs" :value="activeTab" @change="activeTab = $event" />
				<AsyncStatePanel v-if="!filteredRecords.length" class="review-state" state="empty" title="暂无复盘记录" description="完成识鸟并写入日记后，可在这里整理记录。" />
				<view v-else class="record-list">
					<ReviewRecordCard
						v-for="record in filteredRecords"
						:key="record.id"
						:record="record"
						@open="openRecord"
					/>
				</view>
			</template>
		</template>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import AsyncStatePanel from '@/components/common/AsyncStatePanel.vue'
import ReviewFilterTabs from '@/components/assets/ReviewFilterTabs.vue'
import ReviewHeroCard from '@/components/assets/ReviewHeroCard.vue'
import ReviewRecordCard from '@/components/assets/ReviewRecordCard.vue'
import ReviewStats from '@/components/assets/ReviewStats.vue'
import ReviewTaskPanel from '@/components/assets/ReviewTaskPanel.vue'
import { getReviewRecords, getReviewTasks, toggleReviewTask, reviewImages } from '@/common/reviewAssets.js'
import { getToken } from '@/common/request.js'
import { navigate, ROUTES, withQuery } from '@/common/routes.js'

export default {
	components: {
		AppHeader,
		AsyncStatePanel,
		ReviewFilterTabs,
		ReviewHeroCard,
		ReviewRecordCard,
		ReviewStats,
		ReviewTaskPanel
	},
	data() {
		return {
			activeTab: '全部',
			errorText: '',
			images: reviewImages,
			loading: false,
			loggedIn: false,
			records: [],
			tabs: ['全部', '待复盘', '已确认', '待补充', '已归档'],
			tasks: []
		}
	},
	onShow() {
		this.loggedIn = Boolean(getToken())
		if (!this.loggedIn) {
			this.records = []
			this.tasks = []
			this.errorText = ''
			return
		}
		this.load()
	},
	computed: {
		filteredRecords() {
			if (this.activeTab === '全部') return this.records
			return this.records.filter((record) => record.status === this.activeTab)
		},
		stats() {
			return [
				{ label: '复盘记录', value: String(this.records.length) },
				{ label: '待整理', value: String(this.records.filter((record) => record.status !== '已确认' && record.status !== '已归档').length) },
				{ label: '已归档', value: String(this.records.filter((record) => record.status === '已归档').length) }
			]
		}
	},
	methods: {
		async load() {
			if (!this.loggedIn) return
			this.loading = true
			this.errorText = ''
			try {
				const [tasks, records] = await Promise.all([getReviewTasks(), getReviewRecords()])
				this.tasks = tasks
				this.records = records
			} catch (error) {
				this.tasks = []
				this.records = []
				this.errorText = error.message || '复盘数据加载失败'
			} finally {
				this.loading = false
			}
		},
		openLogin() {
			navigate(withQuery(ROUTES.WELCOME, { redirect: '/subpackages/assets/review/index' }))
		},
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
			if (!this.loggedIn || this.loading || this.errorText) return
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

.review-state {
	margin-top: 28rpx;
}

.record-list {
	padding-bottom: 24rpx;
}
</style>
