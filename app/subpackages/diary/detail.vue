<template>
	<view class="page-shell diary-detail">
		<AppHeader title="日记详情" left />

		<view v-if="loading" class="state-card glass-card">正在读取日记…</view>
		<view v-else-if="errorText && !entry" class="state-card glass-card">
			<text>{{ errorText }}</text>
			<button class="state-card__retry" @click="load">重新加载</button>
		</view>
		<template v-else-if="entry">
			<view class="cover-card">
				<PrivateMediaImage class="cover-card__image" :src="entry.image" />
				<view class="cover-card__shade"></view>
				<view class="cover-card__copy">
					<text class="cover-card__date">{{ entry.dateText }}</text>
					<text class="cover-card__species">{{ entry.name }}</text>
					<text v-if="entry.latin" class="cover-card__latin">{{ entry.latin }}</text>
				</view>
			</view>

			<view class="form-card glass-card">
				<label class="field">
					<text class="field__label">标题</text>
					<input v-model="form.title" class="field__input" maxlength="60" placeholder="给这次相遇起个名字" />
				</label>
				<label class="field">
					<text class="field__label">地点</text>
					<input v-model="form.locationName" class="field__input" maxlength="80" placeholder="在哪里看见的" />
				</label>
				<label class="field field--last">
					<text class="field__label">观鸟笔记</text>
					<textarea v-model="form.note" class="field__textarea" maxlength="1000" placeholder="记录环境、行为或当时的感受" />
					<text class="field__count">{{ form.note.length }}/1000</text>
				</label>
			</view>

			<text v-if="errorText" class="inline-error">{{ errorText }}</text>
			<button class="primary-button save-button" :loading="saving" :disabled="saving" @click="save">{{ saving ? '保存中' : '保存日记' }}</button>
			<button class="delete-button" :disabled="deleting" @click="remove">{{ deleting ? '删除中' : '删除这篇日记' }}</button>
		</template>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import PrivateMediaImage from '@/components/common/PrivateMediaImage.vue'
import { deleteDiaryEntry, fetchDiaryDetail, saveDiaryEntry } from '@/common/diary.js'
import { ROUTES, switchPrimary } from '@/common/routes.js'

export default {
	components: { AppHeader, PrivateMediaImage },
	data() {
		return {
			id: '',
			entry: null,
			form: { title: '', locationName: '', note: '' },
			loading: true,
			saving: false,
			deleting: false,
			errorText: ''
		}
	},
	onLoad(options) {
		this.id = options.id || ''
		this.load()
	},
	methods: {
		async load() {
			if (!this.id) {
				this.loading = false
				this.errorText = '缺少日记编号'
				return
			}
			this.loading = true
			this.errorText = ''
			try {
				this.entry = await fetchDiaryDetail(this.id)
				this.form = {
					title: this.entry.title || this.entry.name || '',
					locationName: this.entry.locationName || '',
					note: this.entry.note || ''
				}
			} catch (error) {
				this.errorText = error.message || '日记加载失败'
			} finally {
				this.loading = false
			}
		},
		async save() {
			if (this.saving) return
			this.saving = true
			this.errorText = ''
			try {
				await saveDiaryEntry(this.id, {
					title: this.form.title.trim(),
					locationName: this.form.locationName.trim(),
					note: this.form.note.trim()
				})
				uni.showToast({ title: '已保存', icon: 'success' })
				await this.load()
			} catch (error) {
				this.errorText = error.message || '保存失败'
			} finally {
				this.saving = false
			}
		},
		remove() {
			if (this.deleting) return
			uni.showModal({
				title: '删除日记',
				content: '删除后无法恢复，识别图片也会从这篇日记中解除关联。',
				confirmText: '确认删除',
				confirmColor: '#a43d36',
				success: async (result) => {
					if (!result.confirm) return
					this.deleting = true
					this.errorText = ''
					try {
						await deleteDiaryEntry(this.id)
						uni.showToast({ title: '已删除', icon: 'success' })
						setTimeout(() => switchPrimary(ROUTES.DIARY), 400)
					} catch (error) {
						this.errorText = error.message || '删除失败'
						this.deleting = false
					}
				}
			})
		}
	}
}
</script>

<style scoped>
.diary-detail {
	padding-top: calc(var(--status-bar-height) + 22rpx);
}

.state-card {
	display: flex;
	margin-top: 28rpx;
	padding: 34rpx;
	flex-direction: column;
	color: #52655b;
}

.state-card__retry {
	margin-top: 18rpx;
	color: #315e4d;
	font-weight: 800;
}

.cover-card {
	position: relative;
	height: 440rpx;
	margin-top: 22rpx;
	overflow: hidden;
	border-radius: 30rpx;
	box-shadow: 0 24rpx 48rpx rgba(15, 42, 31, 0.28);
}

.cover-card__image,
.cover-card__shade {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.cover-card__shade {
	background: linear-gradient(180deg, transparent 32%, rgba(8, 26, 19, 0.82));
}

.cover-card__copy {
	position: absolute;
	right: 36rpx;
	bottom: 34rpx;
	left: 36rpx;
	display: flex;
	flex-direction: column;
	color: #ffffff;
}

.cover-card__date {
	font-size: 20rpx;
	opacity: 0.72;
}

.cover-card__species {
	margin-top: 8rpx;
	font-size: 40rpx;
	font-weight: 850;
}

.cover-card__latin {
	margin-top: 5rpx;
	font-size: 22rpx;
	font-style: italic;
	opacity: 0.74;
}

.form-card {
	margin-top: 28rpx;
	padding: 8rpx 30rpx;
}

.field {
	display: flex;
	padding: 28rpx 0;
	border-bottom: 1rpx solid rgba(49, 94, 77, 0.12);
	flex-direction: column;
}

.field--last {
	border-bottom: 0;
}

.field__label {
	color: #315e4d;
	font-size: 21rpx;
	font-weight: 800;
}

.field__input {
	height: 72rpx;
	color: #17352a;
	font-size: 28rpx;
}

.field__textarea {
	width: 100%;
	height: 220rpx;
	margin-top: 18rpx;
	color: #17352a;
	font-size: 25rpx;
	line-height: 1.6;
}

.field__count {
	align-self: flex-end;
	color: #8a9891;
	font-size: 19rpx;
}

.inline-error {
	display: block;
	margin-top: 20rpx;
	color: #a43d36;
	font-size: 23rpx;
}

.save-button {
	margin-top: 28rpx;
}

.delete-button {
	display: flex;
	height: 82rpx;
	margin-top: 16rpx;
	align-items: center;
	justify-content: center;
	color: #a43d36;
	font-size: 24rpx;
	font-weight: 700;
}
</style>
