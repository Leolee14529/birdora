<template>
	<view class="page-shell diary-page">
		<AppHeader title="观鸟日记" :back="false" />

		<view class="diary-hero">
			<image class="diary-hero__image" src="/static/birdora/home-shrike.jpg" mode="aspectFill" />
			<view class="diary-hero__shade"></view>
			<view class="diary-hero__copy">
				<text class="diary-hero__kicker">PRIVATE FIELD NOTES</text>
				<text class="diary-hero__title">你的每一次观鸟，\n都值得被好好记住</text>
				<text class="diary-hero__privacy">这里的内容仅当前账号可见</text>
			</view>
		</view>

		<view v-if="!loggedIn" class="login-card glass-card">
			<text class="login-card__title">登录后查看私人日记</text>
			<text class="login-card__desc">识别结果、地点和笔记会安全地保存在你的账号下。</text>
			<button class="primary-button" @click="openLogin">微信登录</button>
		</view>

		<template v-else>
			<view class="diary-tools">
				<DiaryTabs :active-tab="activeTab" @change="changeTab" />
				<button class="identify-button" hover-class="glass-pressed" @click="openRecognition">识别一只鸟</button>
			</view>

			<view v-if="loading" class="state-card glass-card">正在读取日记…</view>
			<view v-else-if="errorText" class="state-card glass-card">
				<text>{{ errorText }}</text>
				<button class="state-card__retry" @click="load">重新加载</button>
			</view>
			<view v-else-if="!groups.length" class="state-card glass-card">
				<text class="state-card__title">还没有日记</text>
				<text class="state-card__desc">先识别一只鸟，确认结果后会自动写入这里。</text>
			</view>
			<DiaryGroup v-for="group in groups" :key="group.title" :group="group" @select="openDetail" />
		</template>

		<BottomNav active="diary" />
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import BottomNav from '@/components/common/BottomNav.vue'
import DiaryGroup from '@/components/diary/DiaryGroup.vue'
import DiaryTabs from '@/components/diary/DiaryTabs.vue'
import { fetchDiaryGroups } from '@/common/diary.js'
import { getToken } from '@/common/request.js'

export default {
	components: { AppHeader, BottomNav, DiaryGroup, DiaryTabs },
	data() {
		return {
			activeTab: '全部',
			groups: [],
			loading: false,
			errorText: '',
			loggedIn: false
		}
	},
	onShow() {
		this.loggedIn = Boolean(getToken())
		if (this.loggedIn) this.load()
	},
	methods: {
		async load() {
			this.loading = true
			this.errorText = ''
			try {
				this.groups = await fetchDiaryGroups(this.activeTab)
			} catch (error) {
				if (error.statusCode === 401) {
					this.loggedIn = false
					this.groups = []
				} else {
					this.errorText = error.message || '日记加载失败'
				}
			} finally {
				this.loading = false
			}
		},
		changeTab(tab) {
			if (tab === this.activeTab) return
			this.activeTab = tab
			this.load()
		},
		openRecognition() {
			uni.navigateTo({ url: '/subpackages/recognition/index' })
		},
		openDetail(record) {
			uni.navigateTo({ url: '/subpackages/diary/detail?id=' + record.id })
		},
		openLogin() {
			uni.navigateTo({ url: '/pages/auth/welcome?redirect=' + encodeURIComponent('/pages/diary/index') })
		}
	}
}
</script>

<style scoped>
.diary-page {
	padding-top: calc(var(--status-bar-height) + 20rpx);
}

.diary-hero {
	position: relative;
	height: 330rpx;
	margin-top: 22rpx;
	overflow: hidden;
	border-radius: 30rpx;
	box-shadow: 0 24rpx 50rpx rgba(15, 42, 31, 0.26);
}

.diary-hero__image,
.diary-hero__shade {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.diary-hero__shade {
	background: linear-gradient(90deg, rgba(9, 29, 21, 0.88), rgba(9, 29, 21, 0.16));
}

.diary-hero__copy {
	position: relative;
	display: flex;
	height: 100%;
	padding: 42rpx;
	flex-direction: column;
	justify-content: center;
	color: #ffffff;
}

.diary-hero__kicker {
	font-size: 18rpx;
	font-weight: 800;
	letter-spacing: 3rpx;
	opacity: 0.72;
}

.diary-hero__title {
	margin-top: 14rpx;
	font-size: 37rpx;
	font-weight: 800;
	line-height: 1.3;
}

.diary-hero__privacy {
	margin-top: 18rpx;
	font-size: 21rpx;
	opacity: 0.76;
}

.diary-tools {
	display: grid;
	margin-top: 28rpx;
	grid-template-columns: 1fr 190rpx;
	gap: 18rpx;
}

.identify-button {
	display: flex;
	height: 74rpx;
	align-items: center;
	justify-content: center;
	border-radius: 999rpx;
	background: #315e4d;
	box-shadow: 0 12rpx 28rpx rgba(49, 94, 77, 0.24);
	color: #ffffff;
	font-size: 23rpx;
	font-weight: 800;
}

.login-card,
.state-card {
	display: flex;
	margin-top: 28rpx;
	padding: 34rpx;
	align-items: flex-start;
	flex-direction: column;
	color: #52655b;
	line-height: 1.55;
}

.login-card__title,
.state-card__title {
	color: #17352a;
	font-size: 30rpx;
	font-weight: 800;
}

.login-card__desc,
.state-card__desc {
	margin: 12rpx 0 24rpx;
	color: #71827a;
	font-size: 23rpx;
}

.state-card__retry {
	margin-top: 18rpx;
	color: #315e4d;
	font-size: 23rpx;
	font-weight: 800;
}
</style>
