<template>
	<view class="page-shell profile-page">
		<AppHeader title="我的" :back="false" />
		<ProfileSummaryCard :user="user" />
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

export default {
	components: { AppHeader, BottomNav, ProfileMenu, ProfileSummaryCard },
	data() {
		return {
			// 先用登录时存的缓存即时渲染，onShow 再向后端刷新
			user: getCachedUser(),
			menuSections: [
				{
					kicker: 'FIELD NOTES',
					title: '观鸟档案',
					items: [
						{ label: '观鸟成就', hint: '查看观鸟成长轨迹', icon: '/static/birdora/profile/medal.svg', url: '/subpackages/profile/achievement/index' },
						{ label: '观鸟日记', hint: '回看仅自己可见的记录', icon: '/static/birdora/profile/notebook.svg', url: '/pages/diary/index' },
						{ label: '复盘管理', hint: '整理识别与复盘内容', icon: '/static/birdora/profile/clipboard-text.svg', url: '/subpackages/assets/review/index' }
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
		this.refreshProfile()
	},
	methods: {
		// 向后端拉最新资料；后端连不上时静默失败，保留缓存显示
		async refreshProfile() {
			try {
				await syncAllProfileChanges()
				this.user = await fetchProfile()
			} catch (e) {
				// 未登录 / 网络不通：维持缓存，不打断页面
			}
		},
		openItem(item) {
			if (item.url) {
				if (item.url === '/pages/diary/index') {
					uni.redirectTo({ url: item.url })
					return
				}
				uni.navigateTo({ url: item.url })
			}
		}
	}
}
</script>

<style scoped>
.profile-page {
	padding-top: calc(var(--status-bar-height) + 20rpx);
	padding-bottom: calc(132rpx + constant(safe-area-inset-bottom));
	padding-bottom: calc(132rpx + env(safe-area-inset-bottom));
}
</style>
