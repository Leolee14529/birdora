<template>
	<view class="achievement-page">
		<DetailNav title="观鸟成就" />

		<view class="content">
			<AchievementSummary
				:badge="summary.badge"
				:score="summary.score"
				:total="summary.total"
			/>

			<view class="sec-recent-head">
				<SectionHeading
					:title="recentTitle"
				/>
			</view>

			<view class="sec-recent-card">
				<RecentAchievement :item="recent" />
			</view>

			<view class="sec-list-head">
				<SectionHeading :title="listTitle" />
			</view>

			<view class="sec-tabs">
				<AchievementTabs :tabs="tabs" :active-key="activeTab" @change="onTabChange" />
			</view>

			<view class="sec-list-body">
				<AchievementList :items="visibleAchievements" />
			</view>
		</view>
	</view>
</template>

<script>
import DetailNav from '@/components/common/DetailNav.vue'
import AchievementSummary from '@/components/achievement/AchievementSummary.vue'
import SectionHeading from '@/components/achievement/SectionHeading.vue'
import RecentAchievement from '@/components/achievement/RecentAchievement.vue'
import AchievementTabs from '@/components/achievement/AchievementTabs.vue'
import AchievementList from '@/components/achievement/AchievementList.vue'
import { achievementSummary, recentAchievement, achievementTabs, achievementsByTab, fetchAchievementPage } from '@/common/achievements.js'

export default {
	components: { DetailNav, AchievementSummary, SectionHeading, RecentAchievement, AchievementTabs, AchievementList },
	data() {
		return {
			recentTitle: '最近获得',
			listTitle: '成就列表',
			summary: achievementSummary,
			recent: recentAchievement,
			tabs: achievementTabs,
			achievementsByTab,
			activeTab: 'all'
		}
	},
	computed: {
		visibleAchievements() {
			return this.achievementsByTab[this.activeTab] || []
		}
	},
	onShow() {
		this.loadAchievements()
	},
	methods: {
		// 拉真实成就数据；后端不可用时保留静态兜底
		async loadAchievements() {
			try {
				const data = await fetchAchievementPage()
				this.summary = data.summary
				this.recent = data.recent
				this.tabs = data.tabs
				this.achievementsByTab = data.achievementsByTab
			} catch (e) {
				// 未登录 / 网络不通：维持兜底
			}
		},
		onTabChange(key) {
			this.activeTab = key
		}
	}
}
</script>

<style scoped>
.achievement-page {
	min-height: 100vh;
	padding-top: var(--status-bar-height);
	padding-bottom: calc(34rpx + constant(safe-area-inset-bottom));
	padding-bottom: calc(34rpx + env(safe-area-inset-bottom));
	background: #f7f8fa;
}

.content {
	padding: 12rpx 30rpx 0;
}

.sec-recent-head {
	margin-top: 54rpx;
}

.sec-recent-card {
	margin-top: 24rpx;
}

.sec-list-head {
	margin-top: 64rpx;
}

.sec-tabs {
	margin-top: 28rpx;
}

.sec-list-body {
	margin-top: 28rpx;
}
</style>
