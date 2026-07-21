<template>
	<view class="page-shell diary-create">
		<AppHeader title="新建观鸟日记" left />
		<view class="diary-create__intro">
			<text class="diary-create__kicker">FIELD NOTE</text>
			<text class="diary-create__title">把这次相遇，写进自己的记录</text>
			<text class="diary-create__desc">写下一个标题，其余内容都可按你记得的程度补充。</text>
		</view>
		<DiaryCreateForm
			:form="form"
			:photo-paths="photoPaths"
			:species-options="speciesOptions"
			:species-searching="speciesSearching"
			:today="today"
			:saving="saving"
			:error-text="errorText"
			@update-field="updateField"
			@choose-photo="choosePhoto"
			@preview-photo="previewPhoto"
			@remove-photo="removePhoto"
			@select-species="selectSpecies"
			@save="save"
		/>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import DiaryCreateForm from '@/components/diary/DiaryCreateForm.vue'
import { createDiaryEntry, searchDiarySpecies } from '@/common/diary.js'
import { uploadDiaryPhotos } from '@/common/diaryPhotoUpload.js'
import { getToken } from '@/common/request.js'
import { ROUTES } from '@/common/routes.js'

function pad(value) {
	return String(value).padStart(2, '0')
}

function localParts(date = new Date()) {
	return {
		date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
		time: `${pad(date.getHours())}:${pad(date.getMinutes())}`
	}
}

function observedAt(dateValue, timeValue) {
	const dateParts = String(dateValue).split('-').map(Number)
	const timeParts = String(timeValue).split(':').map(Number)
	const date = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], timeParts[0], timeParts[1], 0, 0)
	const matches = date.getFullYear() === dateParts[0] && date.getMonth() === dateParts[1] - 1 && date.getDate() === dateParts[2]
	if (!matches || Number.isNaN(date.getTime())) throw new Error('请选择有效的观察时间')
	if (date.getTime() > Date.now()) throw new Error('观察时间不能晚于现在')
	return date.toISOString()
}

function chooseImages(count) {
	return new Promise((resolve, reject) => {
		uni.chooseImage({
			count,
			sizeType: ['compressed'],
			sourceType: ['album', 'camera'],
			success: (result) => resolve(result.tempFilePaths || []),
			fail: reject
		})
	})
}

export default {
	components: { AppHeader, DiaryCreateForm },
	data() {
		const now = localParts()
		return {
			form: { speciesName: '', speciesId: null, date: now.date, time: now.time, locationName: '', note: '' },
			photoPaths: [],
			speciesOptions: [],
			speciesSearching: false,
			searchVersion: 0,
			today: now.date,
			saving: false,
			errorText: ''
		}
	},
	onLoad() {
		if (!getToken()) this.openLogin()
	},
	onUnload() {
		this.searchVersion += 1
		if (this.speciesTimer) clearTimeout(this.speciesTimer)
	},
	methods: {
		openLogin() {
			const target = encodeURIComponent(ROUTES.DIARY_CREATE)
			uni.redirectTo({ url: `${ROUTES.WELCOME}?redirect=${target}` })
		},
		updateField({ key, value }) {
			if (Object.prototype.hasOwnProperty.call(this.form, key)) this.form[key] = value
			if (key === 'speciesName') {
				this.form.speciesId = null
				this.scheduleSpeciesSearch(value)
			}
			this.errorText = ''
		},
		scheduleSpeciesSearch(value) {
			if (this.speciesTimer) clearTimeout(this.speciesTimer)
			const keyword = String(value || '').trim()
			const version = ++this.searchVersion
			this.speciesOptions = []
			this.speciesSearching = Boolean(keyword)
			if (!keyword) return
			this.speciesTimer = setTimeout(() => this.runSpeciesSearch(keyword, version), 260)
		},
		async runSpeciesSearch(keyword, version) {
			try {
				const items = await searchDiarySpecies(keyword)
				if (version === this.searchVersion) this.speciesOptions = items
			} catch (error) {
				if (version === this.searchVersion) this.speciesOptions = []
			} finally {
				if (version === this.searchVersion) this.speciesSearching = false
			}
		},
		selectSpecies(species) {
			this.searchVersion += 1
			this.form.speciesId = Number(species.id)
			this.form.speciesName = species.comName
			this.speciesOptions = []
			this.speciesSearching = false
		},
		async choosePhoto() {
			try {
				const remaining = 9 - this.photoPaths.length
				if (remaining <= 0) return
				const paths = await chooseImages(remaining)
				this.photoPaths = [...new Set(this.photoPaths.concat(paths))].slice(0, 9)
			} catch (error) {
				if (!/cancel/i.test(error.errMsg || error.message || '')) this.errorText = '无法读取照片，请重试'
			}
		},
		previewPhoto(index) {
			const current = this.photoPaths[index]
			if (current) uni.previewImage({ current, urls: this.photoPaths })
		},
		removePhoto(index) {
			this.photoPaths.splice(index, 1)
		},
		validate() {
			if (!this.form.speciesName.trim()) throw new Error('请填写记录标题')
			return observedAt(this.form.date, this.form.time)
		},
		assertSession(sessionToken) {
			if (!sessionToken || getToken() !== sessionToken) {
				const error = new Error('账号状态已变化，请返回日记后重试')
				error.sessionChanged = true
				throw error
			}
		},
		async save() {
			if (this.saving) return
			this.saving = true
			this.errorText = ''
			try {
				const time = this.validate()
				const sessionToken = getToken()
				this.assertSession(sessionToken)
				const mediaIds = await uploadDiaryPhotos(this.photoPaths, () => this.assertSession(sessionToken))
				this.assertSession(sessionToken)
				const observation = await createDiaryEntry({ ...this.form, observedAt: time, mediaIds })
				this.assertSession(sessionToken)
				uni.showToast({ title: '已存入私人日记', icon: 'success' })
				this.openDetail(observation.id)
			} catch (error) {
				this.errorText = error.message || '日记保存失败'
			} finally {
				this.saving = false
			}
		},
		openDetail(id) {
			uni.redirectTo({ url: `/subpackages/diary/detail?id=${id}` })
		}
	}
}
</script>

<style scoped>
.diary-create {
	padding-top: calc(var(--status-bar-height) + 20rpx);
	padding-bottom: calc(60rpx + env(safe-area-inset-bottom));
}
.diary-create__intro {
	display: flex;
	margin: 30rpx 6rpx 26rpx;
	flex-direction: column;
}
.diary-create__kicker {
	color: var(--bd-accent, #c5a256);
	font-size: 18rpx;
	font-weight: 800;
	letter-spacing: 3rpx;
}
.diary-create__title {
	margin-top: 12rpx;
	color: var(--bd-brand-900, #17352a);
	font-family: var(--bd-font-editorial-serif, serif);
	font-size: 39rpx;
	font-weight: 700;
	line-height: 1.35;
}
.diary-create__desc {
	margin-top: 13rpx;
	color: var(--bd-text, #52655b);
	font-size: 21rpx;
	line-height: 1.5;
}
</style>
