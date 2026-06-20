<template>
	<view class="profile-page">
		<DetailNav title="个人信息" />

		<view class="content">
			<UserSummary :profile="profile" @camera="onCamera" />
			<view class="card-gap">
				<InfoPanel :rows="rows" :today="today" @select="onSelect" @change="onPickerChange" />
			</view>
			<view class="card-gap">
				<StatsPanel :title="statsTitle" :stats="stats" />
			</view>
		</view>

		<view v-if="privacyVisible" class="privacy-mask">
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

function todayText() {
	const d = new Date()
	const pad = (n) => String(n).padStart(2, '0')
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export default {
	components: { DetailNav, UserSummary, InfoPanel, StatsPanel },
	data() {
		return {
			statsTitle: '观鸟数据概览',
			profile,
			rows: profileRows,
			stats: profileStats,
			statsRaw: {},
			today: todayText(),
			saving: false,
			privacyVisible: false
		}
	},
	onShow() {
		this.loadInfo()
	},
	methods: {
		// 向后端拉真实个人信息；失败时保留静态兜底，不打断页面
		async loadInfo() {
			try {
				await syncAllProfileChanges()
				const info = await fetchProfileInfo()
				this.applyInfo(info)
			} catch (e) {
				this.applyUser(getCachedUser())
			}
		},
		applyInfo(info) {
			this.profile = info.profile
			this.rows = info.rows
			this.stats = info.stats
			this.statsRaw = info.rawStats || this.statsRaw
		},
		applyUser(user) {
			if (!user || !Object.keys(user).length) return
			this.applyInfo(buildProfileInfo(user, this.statsRaw))
		},
		onCamera() {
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
			uni.chooseImage({
				count: 1,
				sizeType: ['compressed'],
				sourceType: ['album', 'camera'],
				success: async (res) => {
					try {
						await persistAvatarFile(res.tempFilePaths[0])
						this.applyUser(getCachedUser())
						try {
							const user = await syncPendingAvatar()
							this.applyUser(user)
							uni.showToast({ title: '头像已保存', icon: 'success' })
						} catch (e) {
							uni.showToast({ title: '头像已保存到本地，联网后同步', icon: 'none', duration: 2500 })
						}
					} catch (e) {
						uni.showToast({ title: e.message || '头像保存失败', icon: 'none' })
					}
				}
			})
		},
		onSelect(item) {
			if (!item || this.saving) return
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
			if (item.key === 'level') {
				const level = Number(value)
				if (!Number.isInteger(level) || level < 1 || level > 999) return { error: '等级需要是 1–999 的整数' }
				return { value: level }
			}
			return { value }
		},
		async saveField(item, rawValue) {
			const checked = this.validateField(item, rawValue)
			if (checked.error) {
				uni.showToast({ title: checked.error, icon: 'none' })
				return
			}
			this.saving = true
			const result = await saveProfilePatch({ [item.key]: checked.value })
			this.applyUser(result.user)
			this.saving = false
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

<style scoped>
.profile-page {
	min-height: 100vh;
	padding-top: var(--status-bar-height);
	padding-bottom: calc(24rpx + constant(safe-area-inset-bottom));
	padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
	background: #f7f8fa;
}

.content {
	padding: 12rpx 28rpx 0;
}

.card-gap {
	margin-top: 24rpx;
}

.privacy-mask {
	position: fixed;
	inset: 0;
	z-index: 100;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 40rpx;
	background: rgba(0, 0, 0, 0.48);
}

.privacy-dialog {
	width: 100%;
	padding: 38rpx 34rpx 30rpx;
	border-radius: 28rpx;
	background: #ffffff;
}

.privacy-title,
.privacy-desc,
.privacy-link {
	display: block;
}

.privacy-title {
	color: #17231e;
	font-size: 32rpx;
	font-weight: 700;
}

.privacy-desc {
	margin-top: 20rpx;
	color: #5f6d66;
	font-size: 25rpx;
	line-height: 1.75;
}

.privacy-link {
	margin-top: 18rpx;
	color: #347259;
	font-size: 24rpx;
}

.privacy-actions {
	display: grid;
	margin-top: 30rpx;
	grid-template-columns: 1fr 1fr;
	gap: 18rpx;
}

.privacy-cancel,
.privacy-agree {
	display: flex;
	height: 78rpx;
	align-items: center;
	justify-content: center;
	border-radius: 15rpx;
	font-size: 25rpx;
}

.privacy-cancel {
	background: #eef1ef;
	color: #66736c;
}

.privacy-agree {
	background: #376f57;
	color: #ffffff;
}
</style>
