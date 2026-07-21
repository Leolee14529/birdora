export const recognitionFailureText = Object.freeze({
	INVALID_IMAGE: '图片无法读取，请换一张照片',
	NO_BIRD: '没有检测到鸟，请选择主体更清晰的照片',
	NO_SUPPORTED_SPECIES: '暂未匹配到支持的中国鸟种',
	MODEL_TIMEOUT: '识别超时，请稍后重试',
	TASK_EXPIRED: '识别任务已过期，请重新选择图片',
	SERVICE_UNAVAILABLE: '识别服务暂不可用'
})

export const recognitionProgressText = Object.freeze({
	uploading: '正在上传图片…',
	queued: '正在排队…',
	processing: '正在识别鸟种…',
	confirming: '正在保存记录…'
})

export function createRecognitionState() {
	return {
		loggedIn: false,
		capabilitiesChecked: false,
		capabilityChecking: false,
		recognitionEnabled: false,
		serviceMessage: '',
		state: 'idle',
		imagePath: '',
		media: null,
		taskId: '',
		candidates: [],
		selectedSpeciesId: null,
		errorText: '',
		deadline: 0,
		timer: null,
		transitionTimer: null,
		pollVersion: 0,
		searchVersion: 0,
		manualOpen: false,
		keyword: '',
		searchResults: [],
		searchStatus: 'idle',
		searchMessage: ''
	}
}

export function resetRecognitionSession(target) {
	target.state = 'idle'
	target.imagePath = ''
	target.media = null
	target.taskId = ''
	target.candidates = []
	target.selectedSpeciesId = null
	target.errorText = ''
	target.deadline = 0
	target.manualOpen = false
	target.keyword = ''
	target.searchResults = []
	target.searchStatus = 'idle'
	target.searchMessage = ''
	target.searchVersion += 1
}
