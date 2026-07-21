<template>
	<view class="achievement-page">
		<DetailNav title="观鸟成就" />

		<view v-if="!loggedIn" class="login-gate">
			<text class="login-gate__title">登录后查看观鸟成就</text>
			<text class="login-gate__description">成就进度与最近获得记录只属于当前登录账号。</text>
			<button class="login-gate__button" hover-class="button-hover" @click="openLogin">去登录</button>
		</view>

		<view v-else class="content">
			<view v-if="loading" class="achievement-state">
				<text class="achievement-state__title">正在读取成就</text>
				<text class="achievement-state__description">请稍候，正在同步当前账号的真实进度。</text>
			</view>

			<view v-else-if="errorText" class="achievement-state">
				<text class="achievement-state__title">暂时无法读取成就</text>
				<text class="achievement-state__description">{{ errorText }}</text>
				<button class="achievement-state__button" hover-class="button-hover" @click="loadAchievements">重新加载</button>
			</view>

			<template v-else>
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
			</template>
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
import { fetchAchievementPage } from '@/common/achievements.js'
import { getToken } from '@/common/request.js'

const ACHIEVEMENT_URL = '/subpackages/profile/achievement/index'

function emptySummary() {
	return { badge: '', score: '', total: '' }
}

export default {
	components: { DetailNav, AchievementSummary, SectionHeading, RecentAchievement, AchievementTabs, AchievementList },
	data() {
		return {
			loggedIn: Boolean(getToken()),
			recentTitle: '最近获得',
			listTitle: '成就列表',
			summary: emptySummary(),
			recent: {},
			tabs: [],
			achievementsByTab: { all: [] },
			activeTab: 'all',
			loading: false,
			errorText: ''
		}
	},
	computed: {
		visibleAchievements() {
			return this.achievementsByTab[this.activeTab] || []
		}
	},
	onShow() {
		this.syncSessionView()
	},
	methods: {
		syncSessionView() {
			if (!getToken()) {
				this.resetPrivateView()
				return
			}
			this.loggedIn = true
			this.clearAchievementData()
			this.loadAchievements()
		},
		clearAchievementData() {
			this.summary = emptySummary()
			this.recent = {}
			this.tabs = []
			this.achievementsByTab = { all: [] }
			this.activeTab = 'all'
		},
		resetPrivateView() {
			this.loggedIn = false
			this.clearAchievementData()
			this.loading = false
			this.errorText = ''
		},
		openLogin() {
			const url = `/pages/auth/welcome?redirect=${encodeURIComponent(ACHIEVEMENT_URL)}`
			uni.navigateTo({
				url,
				fail: () => uni.redirectTo({ url })
			})
		},
		// 只展示服务端返回的真实成就；网络异常时显示可重试状态，不回退到示例数据。
		async loadAchievements() {
			const sessionToken = getToken()
			if (!sessionToken) {
				this.resetPrivateView()
				return
			}
			this.loading = true
			this.errorText = ''
			try {
				const data = await fetchAchievementPage()
				if (getToken() !== sessionToken) return
				this.summary = data.summary
				this.recent = data.recent
				this.tabs = data.tabs
				this.achievementsByTab = data.achievementsByTab
				this.loading = false
			} catch (e) {
				if (!getToken() || e.statusCode === 401) {
					this.resetPrivateView()
					return
				}
				if (getToken() !== sessionToken) return
				this.loading = false
				this.errorText = '请检查网络后重试。'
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

.login-gate {
	display: flex;
	margin: 28rpx 30rpx 0;
	padding: 54rpx 38rpx;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	border-radius: 24rpx;
	background: #ffffff;
	box-shadow: 0 10rpx 32rpx rgba(23, 36, 42, 0.06);
	text-align: center;
}

.login-gate__title {
	color: #17352a;
	font-size: 34rpx;
	font-weight: 800;
}

.login-gate__description {
	margin-top: 16rpx;
	color: #69776f;
	font-size: 24rpx;
	line-height: 1.6;
}

.login-gate__button {
	display: flex;
	height: 88rpx;
	margin: 30rpx 0 0;
	padding: 0 34rpx;
	align-items: center;
	justify-content: center;
	border-radius: 20rpx;
	background: #208455;
	color: #ffffff;
	font-size: 25rpx;
	font-weight: 750;
}

.achievement-state {
	display: flex;
	min-height: 320rpx;
	padding: 52rpx 36rpx;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	border-radius: 24rpx;
	background: #ffffff;
	box-shadow: 0 10rpx 32rpx rgba(23, 36, 42, 0.06);
	text-align: center;
}

.achievement-state__title {
	color: #17352a;
	font-size: 32rpx;
	font-weight: 800;
}

.achievement-state__description {
	margin-top: 16rpx;
	color: #69776f;
	font-size: 24rpx;
	line-height: 1.6;
}

.achievement-state__button {
	display: flex;
	height: 88rpx;
	margin: 30rpx 0 0;
	padding: 0 34rpx;
	align-items: center;
	justify-content: center;
	border-radius: 20rpx;
	background: #208455;
	color: #ffffff;
	font-size: 25rpx;
	font-weight: 750;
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
