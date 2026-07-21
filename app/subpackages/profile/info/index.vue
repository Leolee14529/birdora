<template>
	<view class="profile-page">
		<DetailNav title="个人信息" />

		<view v-if="!loggedIn" class="login-gate">
			<text class="login-gate__title">登录后查看个人信息</text>
			<text class="login-gate__description">个人资料、头像和观鸟统计只对当前登录账号显示。</text>
			<button class="login-gate__button" hover-class="button-hover" @click="openLogin">去登录</button>
		</view>

		<view v-else class="content">
			<UserSummary :profile="profile" @camera="onCamera" />
			<view class="card-gap">
				<InfoPanel :rows="rows" :today="today" @select="onSelect" @change="onPickerChange" />
			</view>
			<view class="card-gap">
				<StatsPanel :title="statsTitle" :stats="stats" />
			</view>
		</view>

		<view v-if="loggedIn && privacyVisible" class="privacy-mask">
			<view class="privacy-dialog">
				<text class="privacy-title">头像图片授权说明</text>
				<text class="privacy-desc">我们需要获取你选中的照片，用于设置并展示账号头像。图片仅在你确认选择后上传。</text>
				<text class="privacy-link" @click="openPrivacyPolicy">查看《隐私政策》</text>
				<view class="privacy-actions">
					<button class="privacy-cancel" @click="privacyVisible = false">暂不授权</button>
					<button
						class="privacy-agree"
						open-type="agreePrivacyAuthorization"
						@agreeprivacyauthorization="onPrivacyAgree"
					>同意并继续</button>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import DetailNav from '@/components/common/DetailNav.vue'
import UserSummary from '@/components/profile/UserSummary.vue'
import InfoPanel from '@/components/profile/InfoPanel.vue'
import StatsPanel from '@/components/profile/StatsPanel.vue'
import { profile, profileRows, profileStats, fetchProfileInfo, buildProfileInfo } from '@/common/profileInfo.js'
import {
	getCachedUser,
	saveProfilePatch,
	persistAvatarFile,
	syncPendingAvatar,
	syncAllProfileChanges
} from '@/common/user.js'
import { getToken } from '@/common/request.js'

const INFO_URL = '/subpackages/profile/info/index'
const EDITABLE_FIELDS = new Set(['publicId', 'nickname', 'gender', 'birthday', 'region', 'signature'])

function todayText() {
	const d = new Date()
	const pad = (n) => String(n).padStart(2, '0')
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export default {
	components: { DetailNav, UserSummary, InfoPanel, StatsPanel },
	data() {
		const loggedIn = Boolean(getToken())
		return {
			loggedIn,
			statsTitle: '观鸟数据概览',
			profile: { ...profile },
			rows: loggedIn ? profileRows.map((item) => ({ ...item })) : [],
			stats: loggedIn ? profileStats.map((item) => ({ ...item })) : [],
			statsRaw: {},
			today: todayText(),
			saving: false,
			privacyVisible: false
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
			const cached = getCachedUser()
			if (Object.keys(cached).length) this.applyUser(cached)
			this.loadInfo()
		},
		resetPrivateView() {
			this.loggedIn = false
			this.profile = { ...profile }
			this.rows = []
			this.stats = []
			this.statsRaw = {}
			this.saving = false
			this.privacyVisible = false
		},
		openLogin() {
			const url = `/pages/auth/welcome?redirect=${encodeURIComponent(INFO_URL)}`
			uni.navigateTo({
				url,
				fail: () => uni.redirectTo({ url })
			})
		},
		ensureLoggedIn() {
			if (getToken()) return true
			this.resetPrivateView()
			return false
		},
		// 向后端拉真实个人信息；网络异常时只保留当前账号缓存，401 立即清空视图。
		async loadInfo() {
			const sessionToken = getToken()
			if (!sessionToken) {
				this.resetPrivateView()
				return
			}
			try {
				await syncAllProfileChanges()
				const info = await fetchProfileInfo()
				if (getToken() === sessionToken) this.applyInfo(info)
			} catch (e) {
				if (!getToken() || e.statusCode === 401) {
					this.resetPrivateView()
					return
				}
				const cached = getCachedUser()
				if (Object.keys(cached).length) this.applyUser(cached)
			}
		},
		applyInfo(info) {
			if (!getToken() || !info) return
			this.loggedIn = true
			this.profile = info.profile
			this.rows = info.rows
			this.stats = info.stats
			this.statsRaw = info.rawStats || this.statsRaw
		},
		applyUser(user) {
			if (!getToken() || !user || !Object.keys(user).length) return
			this.applyInfo(buildProfileInfo(user, this.statsRaw))
		},
		onCamera() {
			if (!this.ensureLoggedIn()) return
			if (typeof wx !== 'undefined' && wx.getPrivacySetting) {
				wx.getPrivacySetting({
					success: ({ needAuthorization }) => {
						if (needAuthorization) this.privacyVisible = true
						else this.chooseAvatar()
					},
					fail: () => this.chooseAvatar()
				})
				return
			}
			this.chooseAvatar()
		},
		onPrivacyAgree(event) {
			if (!this.ensureLoggedIn()) return
			const message = event?.detail?.errMsg || ''
			if (message && !message.endsWith(':ok')) {
				uni.showToast({ title: '未获得隐私授权', icon: 'none' })
				return
			}
			this.privacyVisible = false
			this.chooseAvatar()
		},
		openPrivacyPolicy() {
			uni.navigateTo({ url: '/pages/legal/document?type=privacy' })
		},
		chooseAvatar() {
			if (!this.ensureLoggedIn()) return
			uni.chooseImage({
				count: 1,
				sizeType: ['compressed'],
				sourceType: ['album', 'camera'],
				success: async (res) => {
					try {
						await persistAvatarFile(res.tempFilePaths[0])
						if (!this.ensureLoggedIn()) return
						this.applyUser(getCachedUser())
						try {
							const user = await syncPendingAvatar()
							if (!this.ensureLoggedIn()) return
							this.applyUser(user)
							uni.showToast({ title: '头像已保存', icon: 'success' })
						} catch (e) {
							if (!getToken() || e.statusCode === 401) {
								this.resetPrivateView()
								uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
							} else {
								uni.showToast({ title: '头像已保存到本地，联网后同步', icon: 'none', duration: 2500 })
							}
						}
					} catch (e) {
						if (!getToken() || e.statusCode === 401) this.resetPrivateView()
						else uni.showToast({ title: e.message || '头像保存失败', icon: 'none' })
					}
				}
			})
		},
		onSelect(item) {
			if (!this.ensureLoggedIn() || !item || this.saving || !EDITABLE_FIELDS.has(item.key)) return
			uni.showModal({
				title: `修改${item.label}`,
				content: item.value === '未设置' ? '' : String(item.value),
				editable: true,
				placeholderText: `请输入${item.label}`,
				success: (res) => {
					if (!res.confirm) return
					this.saveField(item, res.content)
				}
			})
		},
		onPickerChange({ item, value }) {
			if (!this.ensureLoggedIn() || !item || !EDITABLE_FIELDS.has(item.key)) return
			this.saveField(item, item.editor === 'gender' && value === '未设置' ? null : value)
		},
		validateField(item, rawValue) {
			const value = typeof rawValue === 'string' ? rawValue.trim() : rawValue
			if (item.key === 'publicId') {
				const length = [...String(value).normalize('NFC')].length
				if (length < 2 || length > 20) return { error: '公开 ID 需要 2–20 个字符' }
			}
			if (item.key === 'nickname' && (!value || [...value].length > 30)) return { error: '昵称需要 1–30 个字符' }
			if (item.key === 'signature' && [...String(value)].length > 100) return { error: '个性签名最多 100 个字符' }
			return { value }
		},
		async saveField(item, rawValue) {
			if (!this.ensureLoggedIn() || !EDITABLE_FIELDS.has(item.key)) return
			const checked = this.validateField(item, rawValue)
			if (checked.error) {
				uni.showToast({ title: checked.error, icon: 'none' })
				return
			}
			this.saving = true
			let result
			try {
				result = await saveProfilePatch({ [item.key]: checked.value })
			} finally {
				this.saving = false
			}
			if (result.unauthorized || !getToken()) {
				this.resetPrivateView()
				uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
				return
			}
			this.applyUser(result.user)
			if (result.synced) {
				uni.showToast({ title: '保存成功', icon: 'success' })
			} else if (result.permanent) {
				uni.showToast({ title: result.error.message || '资料格式不正确', icon: 'none', duration: 2500 })
			} else {
				uni.showToast({ title: '已保存到本地，联网后自动同步', icon: 'none', duration: 2500 })
			}
		}
	}
}
</script>

<style scoped src="./index.css"></style>
