<template>
	<view class="page-shell recognition-page">
		<AppHeader title="AI 识鸟" left />
		<view v-if="!loggedIn" class="recognition-login-card glass-card">
			<text class="recognition-login-card__title">登录后开始识鸟</text>
			<text class="recognition-login-card__desc">识别图片和确认结果会关联到你的私人观鸟日记，不会公开展示。</text>
			<button class="primary-button" @click="openLogin">微信登录</button>
		</view>
		<view v-else class="recognition-card glass-card">
			<view class="preview-shell">
				<image v-if="imagePath" class="preview" :src="imagePath" mode="aspectFill" />
				<view v-else class="empty-preview">
					<image class="empty-preview__image" src="/static/birdora/egret.jpg" mode="aspectFill" />
					<view class="empty-preview__shade"></view>
					<view class="empty-preview__copy glass-pill">
						<text>选择一张清晰的鸟类照片</text>
					</view>
				</view>
			</view>
			<button v-if="state === 'idle' || state === 'failed'" class="primary-button choose-button" hover-class="glass-pressed" @click="chooseImage">{{ state === 'failed' ? '换一张图片' : '从相册选择' }}</button>
			<button v-if="state === 'failed' && taskId" class="retry-button glass-pill" hover-class="glass-pressed" @click="retryCurrent">使用当前图片重试</button>
			<view v-if="busy" class="progress"><view class="spinner"></view><text>{{ progressText }}</text></view>
			<text v-if="errorText" class="error-text">{{ errorText }}</text>
			<text class="privacy">照片仅用于鸟种识别；未保存为观测记录的图片将在 24 小时后删除。</text>
		</view>

		<view v-if="loggedIn && state === 'succeeded'" class="result-card glass-card">
			<text class="result-title">请选择最符合的鸟种</text>
			<view v-for="item in candidates" :key="item.speciesId" class="candidate" :class="{ selected: selectedSpeciesId === item.speciesId }" @click="selectedSpeciesId = item.speciesId">
				<view class="candidate-main"><text class="candidate-name">{{ item.comName }}</text><text class="candidate-latin">{{ item.sciName }}</text></view>
				<text class="confidence glass-pill">{{ percent(item.confidence) }}</text>
			</view>
			<view class="manual-row glass-pill" @click="manualOpen = !manualOpen"><text>都不是？手动搜索鸟种</text></view>
			<view v-if="manualOpen" class="manual-search">
				<input v-model="keyword" placeholder="输入中文名或学名" @confirm="runSearch" />
				<button class="manual-search__button glass-pill" hover-class="glass-pressed" @click="runSearch">搜索</button>
				<view v-for="bird in searchResults" :key="bird.id" class="search-item" hover-class="glass-pressed" @click="selectManual(bird)">{{ bird.comName }} · {{ bird.sciName }}</view>
			</view>
			<button class="primary-button confirm" hover-class="glass-pressed" :disabled="!selectedSpeciesId || state === 'confirming'" @click="confirm">{{ state === 'confirming' ? '保存中…' : '确认并写入日记' }}</button>
		</view>
		<BottomNav active="recognition" />
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import BottomNav from '@/components/common/BottomNav.vue'
import { uploadRecognitionImage, createRecognition, getRecognition, retryRecognition, confirmRecognition, searchSpecies } from '@/common/recognition.js'
import { getToken } from '@/common/request.js'

const FAILURE_TEXT = {
	INVALID_IMAGE: '图片无法读取，请换一张照片', NO_BIRD: '没有检测到鸟，请选择主体更清晰的照片',
	NO_SUPPORTED_SPECIES: '暂未匹配到支持的中国鸟种', MODEL_TIMEOUT: '识别超时，请稍后重试',
	TASK_EXPIRED: '识别任务已过期，请重新选择图片', SERVICE_UNAVAILABLE: '识别服务暂不可用'
}

export default {
	components: { AppHeader, BottomNav },
	data() { return { loggedIn:false, state:'idle', imagePath:'', media:null, taskId:'', candidates:[], selectedSpeciesId:null, errorText:'', deadline:0, timer:null, manualOpen:false, keyword:'', searchResults:[] } },
	computed: {
		busy() { return ['uploading','queued','processing','confirming'].includes(this.state) },
		progressText() { return { uploading:'正在上传图片…', queued:'正在排队…', processing:'正在识别鸟种…', confirming:'正在保存记录…' }[this.state] || '' }
	},
	onShow() { this.loggedIn=Boolean(getToken()) },
	onUnload() { this.stopPolling() },
	methods: {
		openLogin() { uni.navigateTo({ url:'/pages/auth/welcome?redirect=' + encodeURIComponent('/subpackages/recognition/index') }) },
		percent(value) { return `${Math.round(Number(value || 0) * 100)}%` },
		chooseImage() {
			uni.chooseImage({ count:1, sourceType:['album'], sizeType:['compressed'], success: async (res) => { await this.start(res.tempFilePaths[0]) } })
		},
		async start(path) {
			this.stopPolling(); this.imagePath=path; this.errorText=''; this.candidates=[]; this.selectedSpeciesId=null; this.taskId=''; this.state='uploading'
			try {
				const info = await new Promise((resolve,reject) => uni.getFileInfo({ filePath:path, success:resolve, fail:reject }))
				if (info.size > 10 * 1024 * 1024) throw new Error('图片不能超过 10 MB')
				const uploadPath = await this.compress(path)
				this.imagePath = uploadPath
				this.media = await uploadRecognitionImage(uploadPath)
				const task = await createRecognition(this.media.id)
				this.taskId=task.id; this.state='queued'; this.deadline=Date.now()+45000; this.poll()
			} catch (e) { this.fail(e.message) }
		},
		async compress(path) {
			if (typeof uni.compressImage !== 'function') return path
			let imageInfo = null
			if (typeof uni.getImageInfo === 'function') {
				try {
					imageInfo = await new Promise((resolve, reject) => uni.getImageInfo({ src:path, success:resolve, fail:reject }))
				} catch (e) {
					// 某些较低基础库无法读取 WebP 尺寸，交给服务端继续校验。
				}
			}
			const options = { src:path, quality:80 }
			if (imageInfo && imageInfo.width && imageInfo.height) {
				const scale = Math.min(1, 1600 / Math.max(imageInfo.width, imageInfo.height))
				if (scale < 1) {
					options.compressedWidth = Math.max(1, Math.round(imageInfo.width * scale))
					options.compressedHeight = Math.max(1, Math.round(imageInfo.height * scale))
				}
			}
			return new Promise((resolve) => uni.compressImage({
				...options,
				success:(res)=>resolve(res.tempFilePath),
				fail:()=>resolve(path)
			}))
		},
		async retryCurrent() {
			this.errorText=''; this.state='queued'; this.deadline=Date.now()+45000
			try { await retryRecognition(this.taskId); this.poll() } catch(e) { this.fail(e.message) }
		},
		async poll() {
			if (Date.now() > this.deadline) return this.fail('识别等待超时，请重试')
			try {
				const task = await getRecognition(this.taskId)
				if (task.status === 'succeeded') { this.state='succeeded'; this.candidates=task.candidates || []; return }
				if (task.status === 'failed') return this.fail(FAILURE_TEXT[task.failureCode] || '识别失败，请重试')
				this.state = task.status === 'processing' ? 'processing' : 'queued'
				this.timer=setTimeout(() => this.poll(),1500)
			} catch(e) { this.fail(e.message) }
		},
		stopPolling() { if(this.timer) clearTimeout(this.timer); this.timer=null },
		fail(message) { this.stopPolling(); this.state='failed'; this.errorText=message },
		async runSearch() { if(!this.keyword.trim()) return; try { this.searchResults=await searchSpecies(this.keyword.trim()) } catch(e) { this.errorText=e.message } },
		selectManual(bird) { this.selectedSpeciesId=bird.id; this.candidates=[...this.candidates.filter(x=>x.speciesId!==bird.id),{rank:0,speciesId:bird.id,comName:bird.comName,sciName:bird.sciName,confidence:0}]; this.manualOpen=false },
		async confirm() {
			if(!this.selectedSpeciesId || this.state==='confirming') return
			this.state='confirming'
			try { await confirmRecognition(this.taskId,this.selectedSpeciesId); uni.showToast({title:'已写入日记',icon:'success'}); setTimeout(()=>uni.redirectTo({url:'/pages/diary/index'}),500) }
			catch(e) { this.state='succeeded'; this.errorText=e.message }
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

.recognition-card,
.result-card {
	margin-bottom: 28rpx;
	padding: 28rpx;
}

.recognition-login-card {
	display: flex;
	margin-top: 22rpx;
	padding: 38rpx;
	align-items: flex-start;
	flex-direction: column;
}

.recognition-login-card__title {
	color: #17352a;
	font-size: 31rpx;
	font-weight: 850;
}

.recognition-login-card__desc {
	margin: 14rpx 0 28rpx;
	color: #71827a;
	font-size: 23rpx;
	line-height: 1.6;
}

.preview-shell {
	position: relative;
	width: 100%;
	height: 440rpx;
	margin-bottom: 26rpx;
	overflow: hidden;
	border-radius: 26rpx;
	background: rgba(29, 73, 56, 0.18);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.58) inset,
		0 18rpx 42rpx rgba(15, 42, 31, 0.16);
}

.preview,
.empty-preview,
.empty-preview__image,
.empty-preview__shade {
	position: absolute;
	top: 0;
	right: 0;
	bottom: 0;
	left: 0;
	width: 100%;
	height: 100%;
}

.empty-preview__shade {
	background:
		linear-gradient(180deg, rgba(255, 255, 255, 0.16), rgba(16, 39, 30, 0.5)),
		radial-gradient(circle at 70% 20%, rgba(255, 255, 255, 0.24), transparent 34%);
}

.empty-preview__copy {
	position: absolute;
	right: 28rpx;
	bottom: 28rpx;
	left: 28rpx;
	display: flex;
	min-height: 72rpx;
	padding: 0 28rpx;
	align-items: center;
	justify-content: center;
	color: #ffffff;
	font-size: 27rpx;
	font-weight: 700;
}

.choose-button {
	box-shadow: 0 16rpx 34rpx rgba(47, 107, 81, 0.28);
}

.retry-button {
	display: flex;
	height: 76rpx;
	margin-top: 16rpx;
	align-items: center;
	justify-content: center;
	color: #244e3e;
	font-size: 26rpx;
	font-weight: 700;
}

.privacy {
	display: block;
	margin-top: 22rpx;
	color: #607069;
	font-size: 22rpx;
	line-height: 1.5;
}

.progress {
	display: flex;
	margin-top: 18rpx;
	padding: 24rpx;
	align-items: center;
	justify-content: center;
	border-radius: 22rpx;
	background: rgba(255, 255, 255, 0.42);
	color: #2f6b51;
	font-weight: 700;
}

.spinner {
	width: 30rpx;
	height: 30rpx;
	margin-right: 16rpx;
	border: 4rpx solid rgba(47, 107, 81, 0.18);
	border-top-color: #2f6b51;
	border-radius: 50%;
	animation: spin 1s linear infinite;
}

@keyframes spin {
	to { transform: rotate(360deg); }
}

.error-text {
	display: block;
	margin-top: 18rpx;
	color: #b23f37;
	font-weight: 700;
}

.result-title {
	display: block;
	margin-bottom: 20rpx;
	color: #13251d;
	font-size: 32rpx;
	font-weight: 800;
}

.candidate {
	display: flex;
	min-height: 112rpx;
	margin-bottom: 14rpx;
	padding: 22rpx 18rpx;
	align-items: center;
	border-radius: 22rpx;
	background: rgba(255, 255, 255, 0.34);
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.42) inset;
}

.candidate.selected {
	background: rgba(223, 238, 230, 0.78);
	box-shadow:
		0 0 0 2rpx rgba(47, 107, 81, 0.28) inset,
		0 12rpx 26rpx rgba(47, 107, 81, 0.12);
}

.candidate-main {
	display: flex;
	flex: 1;
	flex-direction: column;
}

.candidate-name {
	color: #13251d;
	font-size: 30rpx;
	font-weight: 800;
}

.candidate-latin {
	margin-top: 6rpx;
	color: #64736c;
	font-size: 22rpx;
}

.confidence {
	display: flex;
	min-width: 84rpx;
	height: 46rpx;
	align-items: center;
	justify-content: center;
	color: #2f6b51;
	font-size: 22rpx;
	font-weight: 800;
}

.manual-row {
	display: flex;
	height: 72rpx;
	margin-top: 6rpx;
	padding: 0 24rpx;
	align-items: center;
	justify-content: center;
	color: #2f6b51;
	font-size: 25rpx;
	font-weight: 700;
}

.manual-search {
	margin-top: 18rpx;
}

.manual-search input {
	height: 76rpx;
	padding: 0 22rpx;
	border-radius: 20rpx;
	background: rgba(255, 255, 255, 0.54);
	color: #13251d;
}

.manual-search__button {
	display: flex;
	height: 70rpx;
	margin: 12rpx 0;
	align-items: center;
	justify-content: center;
	color: #244e3e;
	font-weight: 800;
}

.search-item {
	margin-top: 10rpx;
	padding: 20rpx;
	border-radius: 18rpx;
	background: rgba(255, 255, 255, 0.34);
	color: #203d31;
}

.confirm {
	margin-top: 28rpx;
}
</style>
