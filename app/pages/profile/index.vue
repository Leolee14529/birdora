<template>
	<view class="page-shell profile-page">
		<AppHeader title="我的" :back="false" />
		<view v-if="!loggedIn" class="profile-guest glass-card">
			<text class="profile-guest__kicker">PRIVATE BIRDING</text>
			<text class="profile-guest__title">登录后查看你的观鸟档案</text>
			<text class="profile-guest__description">昵称、观鸟 ID、成就与个人资料只在当前账号登录后显示。</text>
			<button class="profile-guest__button" hover-class="button-hover" @click="openLogin()">登录 Birdora</button>
		</view>
		<ProfileSummaryCard v-else :user="user" />
		<ProfileMenu :sections="menuSections" @select="openItem" />
		<BottomNav active="profile" />
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import BottomNav from '@/components/common/BottomNav.vue'
import ProfileMenu from '@/components/profile/ProfileMenu.vue'
import ProfileSummaryCard from '@/components/profile/ProfileSummaryCard.vue'
import { getCachedUser, fetchProfile, syncAllProfileChanges } from '@/common/user.js'
import { getToken } from '@/common/request.js'
import { ROUTES, switchPrimary } from '@/common/routes.js'

const PROFILE_URL = ROUTES.PROFILE
const PRIVATE_ROUTES = new Set([
	'/subpackages/profile/achievement/index',
	'/pages/diary/index',
	'/subpackages/profile/info/index',
	'/subpackages/profile/settings/index'
])

export default {
	components: { AppHeader, BottomNav, ProfileMenu, ProfileSummaryCard },
	data() {
		const loggedIn = Boolean(getToken())
		return {
			loggedIn,
			user: loggedIn ? getCachedUser() : {},
			menuSections: [
				{
					kicker: 'FIELD NOTES',
					title: '观鸟档案',
					items: [
						{ label: '观鸟成就', hint: '查看观鸟成长轨迹', icon: '/static/birdora/profile/medal.svg', url: '/subpackages/profile/achievement/index' },
						{ label: '观鸟日记', hint: '回看仅自己可见的记录', icon: '/static/birdora/profile/notebook.svg', url: '/pages/diary/index' }
					]
				},
				{
					kicker: 'ACCOUNT',
					title: '账户',
					items: [
						{ label: '个人信息', hint: '编辑头像与基本资料', icon: '/static/birdora/profile/user-circle.svg', url: '/subpackages/profile/info/index' },
						{ label: '账号与安全', hint: '管理登录与账号安全', icon: '/static/birdora/profile/shield-check.svg', url: '/subpackages/profile/settings/index' }
					]
				}
			]
		}
	},
	onShow() {
		this.syncSessionView()
	},
	methods: {
		syncSessionView() {
			this.loggedIn = Boolean(getToken())
			this.user = this.loggedIn ? getCachedUser() : {}
			if (this.loggedIn) this.refreshProfile()
		},
		showGuest() {
			this.loggedIn = false
			this.user = {}
		},
		// 向后端拉最新资料；网络异常时保留当前账号缓存，401 立即切回游客态。
		async refreshProfile() {
			const sessionToken = getToken()
			if (!sessionToken) {
				this.showGuest()
				return
			}
			try {
				await syncAllProfileChanges()
				const user = await fetchProfile()
				if (getToken() === sessionToken) this.user = user
			} catch (e) {
				if (!getToken() || e.statusCode === 401) this.showGuest()
			}
		},
		openLogin(redirect = PROFILE_URL) {
			const target = PRIVATE_ROUTES.has(redirect) ? redirect : PROFILE_URL
			const url = `/pages/auth/welcome?redirect=${encodeURIComponent(target)}`
			uni.navigateTo({
				url,
				fail: () => uni.redirectTo({ url })
			})
		},
		openItem(item) {
			if (!item?.url) return
			if (!getToken()) {
				this.showGuest()
				this.openLogin(item.url)
				return
			}
			if (item.url === ROUTES.DIARY) {
				switchPrimary(item.url)
				return
			}
			uni.navigateTo({ url: item.url })
		}
	}
}
</script>

<style scoped>
.profile-page {
	padding-top: calc(var(--status-bar-height) + 20rpx);
}

.profile-guest {
	display: flex;
	min-height: 300rpx;
	margin-top: 22rpx;
	padding: 36rpx 34rpx;
	align-items: flex-start;
	justify-content: center;
	flex-direction: column;
}

.profile-guest__kicker,
.profile-guest__title,
.profile-guest__description {
	display: block;
}

.profile-guest__kicker {
	color: #5f8876;
	font-size: 18rpx;
	font-weight: 800;
	letter-spacing: 3rpx;
}

.profile-guest__title {
	margin-top: 16rpx;
	color: #17352a;
	font-size: 34rpx;
	font-weight: 800;
	line-height: 1.35;
}

.profile-guest__description {
	margin-top: 14rpx;
	color: #607069;
	font-size: 23rpx;
	line-height: 1.6;
}

.profile-guest__button {
	display: flex;
	height: 76rpx;
	margin: 28rpx 0 0;
	padding: 0 30rpx;
	align-items: center;
	justify-content: center;
	border-radius: 20rpx;
	background: #315e4d;
	color: #ffffff;
	font-size: 25rpx;
	font-weight: 750;
}
</style>
