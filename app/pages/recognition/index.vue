<template>
	<view class="page-shell recognition-page">
		<AppHeader title="AI 识鸟" :back="false" />
		<RecognitionLoginCard v-if="!loggedIn" @login="openLogin" />
		<RecognitionPhotoPanel
			v-else
			:image-path="imagePath"
			:state="state"
			:task-id="taskId"
			:busy="busy"
			:service-state="serviceState"
			:service-message="serviceMessage"
			:progress-text="progressText"
			:error-text="errorText"
			@camera="chooseImage('camera')"
			@album="chooseImage('album')"
			@preview="previewImage"
			@check-service="checkCapability(true)"
			@retry="retryCurrent"
		/>
		<RecognitionResultPanel
			v-if="loggedIn && resultVisible"
			:candidates="candidates"
			:selected-species-id="selectedSpeciesId"
			:confirming="state === 'confirming'"
			:manual-open="manualOpen"
			:keyword="keyword"
			:search-results="searchResults"
			:search-status="searchStatus"
			:search-message="searchMessage"
			:confirm-error="state === 'succeeded' ? errorText : ''"
			@select="selectedSpeciesId = $event"
			@toggle-manual="manualOpen = !manualOpen"
			@keyword-change="updateKeyword"
			@search="runSearch"
			@select-manual="selectManual"
			@confirm="confirm"
		/>
		<BottomNav active="recognition" />
	</view>
</template>
<script>
import AppHeader from '@/components/common/AppHeader.vue'
import BottomNav from '@/components/common/BottomNav.vue'
import { confirmRecognition, createRecognition, getCapabilities, getRecognition, retryRecognition, searchSpecies, uploadRecognitionImage } from '@/common/recognition.js'
import { getToken } from '@/common/request.js'
import { navigate, ROUTES, switchPrimary, withQuery } from '@/common/routes.js'
import RecognitionLoginCard from './components/RecognitionLoginCard.vue'
import RecognitionPhotoPanel from './components/RecognitionPhotoPanel.vue'
import RecognitionResultPanel from './components/RecognitionResultPanel.vue'
import { chooseRecognitionImage, validateAndCompressImage } from './recognitionMedia.js'
import { createRecognitionState, recognitionFailureText, recognitionProgressText, resetRecognitionSession } from './recognitionState.js'
export default {
	components: {
		AppHeader,
		BottomNav,
		RecognitionLoginCard,
		RecognitionPhotoPanel,
		RecognitionResultPanel
	},
	data() {
		return createRecognitionState()
	},
	computed: {
		busy() {
			return ['uploading', 'queued', 'processing', 'confirming'].includes(this.state)
		},
		resultVisible() {
			return this.state === 'succeeded' || this.state === 'confirming'
		},
		serviceState() {
			if (this.capabilityChecking || !this.capabilitiesChecked) return 'checking'
			return this.recognitionEnabled ? 'ready' : 'unavailable'
		},
		progressText() {
			return recognitionProgressText[this.state] || ''
		}
	},
	created() {
		this._sessionToken = ''
		this._pageVisible = false
	},
	onShow() {
		const sessionToken = getToken() || ''
		this._pageVisible = true
		if (!sessionToken) {
			this.loggedIn = false
			this.clearTransitionTimer()
			this.resetPolling()
			resetRecognitionSession(this)
			this._sessionToken = ''
			return
		}
		if (this._sessionToken && this._sessionToken !== sessionToken) {
			this.clearTransitionTimer()
			this.resetPolling()
			resetRecognitionSession(this)
		}
		this._sessionToken = sessionToken
		this.loggedIn = true
		this.checkCapability()
		if (this.taskId && ['queued', 'processing'].includes(this.state)) {
			const version = this.resetPolling()
			this.poll(version)
		}
	},
	onHide() {
		this._pageVisible = false
		this.resetPolling()
		if (this.state === 'confirming' || this.transitionTimer) {
			this.clearTransitionTimer()
			resetRecognitionSession(this)
		}
	},
	onUnload() {
		this._pageVisible = false
		this.resetPolling()
		this.clearTransitionTimer()
		resetRecognitionSession(this)
		this._sessionToken = ''
	},
	methods: {
		openLogin() { navigate(withQuery(ROUTES.WELCOME, { redirect: ROUTES.RECOGNITION })) },
		async checkCapability(force = false) {
			if (this.capabilitiesChecked && !force) return this.recognitionEnabled
			this.capabilityChecking = true
			try {
				const capabilities = await getCapabilities()
				this.recognitionEnabled = capabilities && capabilities.aiRecognition === true
				this.serviceMessage = this.recognitionEnabled ? '' : '识别服务正在维护，恢复后即可继续使用'
			} catch (error) {
				this.recognitionEnabled = false
				this.serviceMessage = '网络连接异常，请稍后重新检测'
			} finally {
				this.capabilitiesChecked = true
				this.capabilityChecking = false
			}
			return this.recognitionEnabled
		},
		async chooseImage(sourceType) {
			if (!(await this.checkCapability())) return
			try {
				const path = await chooseRecognitionImage(sourceType)
				if (path) await this.start(path)
			} catch (error) {
				this.state = 'failed'
				this.errorText = error.message
			}
		},
		previewImage() {
			if (this.imagePath) uni.previewImage({ current: this.imagePath, urls: [this.imagePath] })
		},
		async start(path) {
			const version = this.resetPolling()
			this.imagePath = path
			this.errorText = ''
			this.candidates = []
			this.selectedSpeciesId = null
			this.taskId = ''
			this.manualOpen = false
			this.updateKeyword('')
			this.state = 'uploading'
			try {
				const uploadPath = await validateAndCompressImage(path)
				if (!this.isCurrent(version)) return
				this.imagePath = uploadPath
				this.media = await uploadRecognitionImage(uploadPath)
				if (!this.isCurrent(version)) return
				const task = await createRecognition(this.media.id)
				if (!this.isCurrent(version)) return
				this.taskId = task.id
				this.state = 'queued'
				this.deadline = Date.now() + 45000
				this.poll(version)
			} catch (error) {
				this.fail(error.message, version)
			}
		},
		async retryCurrent() {
			const version = this.resetPolling()
			this.errorText = ''
			this.state = 'queued'
			this.deadline = Date.now() + 45000
			try {
				await retryRecognition(this.taskId)
				if (this.isCurrent(version)) this.poll(version)
			} catch (error) {
				this.fail(error.message, version)
			}
		},
		async poll(version) {
			if (!this.isCurrent(version)) return
			if (Date.now() > this.deadline) return this.fail('识别等待超时，请重试', version)
			try {
				const task = await getRecognition(this.taskId)
				if (!this.isCurrent(version)) return
				if (task.status === 'succeeded') {
					const candidates = task.candidates || []
					if (!candidates.length) return this.fail('未获得可确认的鸟种，请换一张照片', version)
					this.candidates = candidates
					this.selectedSpeciesId = candidates[0].speciesId
					this.state = 'succeeded'
					if (typeof uni.vibrateShort === 'function') uni.vibrateShort({ type: 'light' })
					return
				}
				if (task.status === 'failed') return this.fail(recognitionFailureText[task.failureCode] || '识别失败，请重试', version)
				this.state = task.status === 'processing' ? 'processing' : 'queued'
				this.timer = setTimeout(() => this.poll(version), 1500)
			} catch (error) {
				this.fail(error.message, version)
			}
		},
		isCurrent(version) { return version === this.pollVersion },
		resetPolling() {
			if (this.timer) clearTimeout(this.timer)
			this.timer = null
			this.pollVersion += 1
			return this.pollVersion
		},
		clearTransitionTimer() {
			if (this.transitionTimer) clearTimeout(this.transitionTimer)
			this.transitionTimer = null
		},
		fail(message, version) {
			if (version !== undefined && !this.isCurrent(version)) return
			if (this.timer) clearTimeout(this.timer)
			this.timer = null
			this.state = 'failed'
			this.errorText = message || '识别失败，请重试'
		},
		async runSearch() {
			const keyword = this.keyword.trim()
			if (!keyword) {
				this.searchStatus = 'empty'
				this.searchMessage = '请输入鸟种中文名或学名'
				return
			}
			const version = ++this.searchVersion
			this.searchStatus = 'loading'
			this.searchMessage = ''
			try {
				const results = await searchSpecies(keyword)
				if (version !== this.searchVersion) return
				this.searchResults = results
				this.searchStatus = results.length ? 'ready' : 'empty'
				this.searchMessage = results.length ? '' : '没有找到相关鸟种，请尝试其他名称'
			} catch (error) {
				if (version !== this.searchVersion) return
				this.searchStatus = 'error'
				this.searchMessage = error.message || '搜索失败，请稍后重试'
			}
		},
		updateKeyword(value) {
			this.keyword = value
			this.searchVersion += 1
			this.searchResults = []
			this.searchStatus = 'idle'
			this.searchMessage = ''
		},
		selectManual(bird) {
			this.selectedSpeciesId = bird.id
			this.candidates = [
				{ rank: 0, speciesId: bird.id, comName: bird.comName, sciName: bird.sciName, manual: true },
				...this.candidates.filter((item) => item.speciesId !== bird.id)
			]
			this.manualOpen = false
		},
		async confirm() {
			if (!this.selectedSpeciesId || this.state === 'confirming') return
			const sessionToken = getToken()
			this.errorText = ''
			this.state = 'confirming'
			try {
				await confirmRecognition(this.taskId, this.selectedSpeciesId)
				if (!this._pageVisible || getToken() !== sessionToken || this.state !== 'confirming') return
				uni.showToast({ title: '已写入日记', icon: 'success' })
				this.transitionTimer = setTimeout(() => {
					this.transitionTimer = null
					resetRecognitionSession(this)
					switchPrimary(ROUTES.DIARY)
				}, 500)
			} catch (error) {
				if (!this._pageVisible || getToken() !== sessionToken || this.state !== 'confirming') return
				this.state = 'succeeded'
				this.errorText = error.message
			}
		}
	}
}
</script>
<style scoped>
.recognition-page {
	padding-top: calc(var(--status-bar-height) + 130rpx);
	background:
		radial-gradient(circle at 18% 7%, rgba(47, 107, 81, 0.34) 0, transparent 42%),
		radial-gradient(circle at 90% 38%, rgba(195, 160, 84, 0.22) 0, transparent 38%),
		linear-gradient(180deg, #dcebe1 0%, #eef5f0 44%, #d4e1d8 100%);
}
</style>
