<template>
	<view class="page-shell page-shell--with-dock profile-page">
		<ProfileSummaryCard :user="user" />
		<ProfileMenu :menu="menu" @select="openItem" />
		<BottomNav active="profile" />
	</view>
</template>

<script>
import BottomNav from '@/components/common/BottomNav.vue'
import ProfileMenu from '@/components/profile/ProfileMenu.vue'
import ProfileSummaryCard from '@/components/profile/ProfileSummaryCard.vue'
import { getCachedUser, fetchProfile, syncAllProfileChanges } from '@/common/user.js'

export default {
	components: { BottomNav, ProfileMenu, ProfileSummaryCard },
	data() {
		return {
			// 先用登录时存的缓存即时渲染，onShow 再向后端刷新
			user: getCachedUser(),
			menu: [
				{ label: '个人信息', icon: '/static/birdora/profile-person.png', url: '/subpackages/profile/info/index' },
				{ label: '观鸟成就', icon: '/static/birdora/profile-achievement.png', url: '/subpackages/profile/achievement/index' },
				{ label: '观测记录', icon: '/static/birdora/profile-records.png', url: '/subpackages/social/records/index' },
				{ label: '复盘管理', icon: '/static/birdora/profile-review.png', url: '/subpackages/assets/review/index' },
				{ label: '账号与安全', icon: '/static/birdora/profile-settings.png', url: '/subpackages/profile/settings/index' }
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
				uni.navigateTo({ url: item.url })
			}
		}
	}
}
</script>

<style scoped>
.profile-page {
	padding-top: 208rpx;
}
</style>
