<template>
	<view class="settings-page">
		<AppHeader title="账号与安全" />

		<view class="settings-card">
			<text class="settings-title">退出登录</text>
			<text class="settings-desc">退出后，本机登录凭证和个人资料缓存将被清除。</text>
			<button class="settings-button" @click="logout">退出当前账号</button>
		</view>

		<view class="settings-card settings-card--danger">
			<text class="settings-title">永久注销账号</text>
			<text class="settings-desc">注销后，账号、个人资料、观测记录、收藏、成就进度和已上传文件将永久删除，无法恢复。</text>
			<input
				v-model="password"
				class="settings-input"
				password
				maxlength="64"
				placeholder="请输入当前账号密码"
			/>
			<text v-if="errorText" class="settings-error">{{ errorText }}</text>
			<button class="settings-button settings-button--danger" :disabled="deleting" @click="confirmDelete">
				{{ deleting ? '正在注销…' : '永久注销账号' }}
			</button>
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import { clearToken, del } from '@/common/request.js'
import { clearUserData } from '@/common/user.js'

export default {
	components: { AppHeader },
	data() {
		return { password: '', errorText: '', deleting: false }
	},
	methods: {
		clearSession() {
			clearToken()
			clearUserData()
		},
		logout() {
			uni.showModal({
				title: '退出登录',
				content: '确定退出当前账号吗？',
				success: ({ confirm }) => {
					if (!confirm) return
					this.clearSession()
					uni.reLaunch({ url: '/pages/auth/welcome' })
				}
			})
		},
		confirmDelete() {
			if (!this.password) {
				this.errorText = '请输入当前账号密码'
				return
			}
			uni.showModal({
				title: '确认永久注销',
				content: '所有账号数据将立即永久删除且无法恢复。确定继续吗？',
				confirmText: '永久删除',
				confirmColor: '#c0392b',
				success: ({ confirm }) => {
					if (confirm) this.deleteAccount()
				}
			})
		},
		async deleteAccount() {
			if (this.deleting) return
			this.deleting = true
			this.errorText = ''
			try {
				await del('/users/me', { password: this.password })
				this.clearSession()
				uni.showToast({ title: '账号已注销', icon: 'success' })
				setTimeout(() => uni.reLaunch({ url: '/pages/auth/welcome' }), 700)
			} catch (error) {
				this.errorText = error.message || '注销失败，请稍后重试'
			} finally {
				this.deleting = false
			}
		}
	}
}
</script>

<style scoped>
.settings-page {
	min-height: 100vh;
	padding: var(--status-bar-height) 28rpx 60rpx;
	background: #f5f7f6;
}

.settings-card {
	margin-top: 28rpx;
	padding: 32rpx;
	border-radius: 24rpx;
	background: #ffffff;
	box-shadow: 0 12rpx 30rpx rgba(28, 56, 44, 0.06);
}

.settings-card--danger {
	margin-top: 24rpx;
}

.settings-title,
.settings-desc,
.settings-error {
	display: block;
}

.settings-title {
	color: #17231e;
	font-size: 30rpx;
	font-weight: 700;
}

.settings-desc {
	margin-top: 14rpx;
	color: #748079;
	font-size: 24rpx;
	line-height: 1.7;
}

.settings-input {
	height: 84rpx;
	margin-top: 24rpx;
	padding: 0 24rpx;
	border: 1rpx solid #dfe5e1;
	border-radius: 16rpx;
	background: #fafbfa;
	font-size: 26rpx;
}

.settings-error {
	margin-top: 12rpx;
	color: #bf3b32;
	font-size: 23rpx;
}

.settings-button {
	display: flex;
	height: 84rpx;
	margin-top: 24rpx;
	align-items: center;
	justify-content: center;
	border-radius: 16rpx;
	background: #edf3f0;
	color: #315f4d;
	font-size: 27rpx;
	font-weight: 650;
}

.settings-button--danger {
	background: #fff0ee;
	color: #b5352c;
}
</style>
