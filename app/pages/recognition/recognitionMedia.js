const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_IMAGE_EDGE = 1600

function callUni(method, options) {
	return new Promise((resolve, reject) => uni[method]({ ...options, success: resolve, fail: reject }))
}

export function buildCompressionOptions(path, imageInfo, maxEdge = MAX_IMAGE_EDGE) {
	const options = { src: path, quality: 80 }
	if (!imageInfo || !imageInfo.width || !imageInfo.height) return options
	const scale = Math.min(1, maxEdge / Math.max(imageInfo.width, imageInfo.height))
	if (scale < 1) {
		options.compressedWidth = Math.max(1, Math.round(imageInfo.width * scale))
		options.compressedHeight = Math.max(1, Math.round(imageInfo.height * scale))
	}
	return options
}

async function readImageInfo(path) {
	if (typeof uni.getImageInfo !== 'function') return null
	try {
		return await callUni('getImageInfo', { src: path })
	} catch (error) {
		// 较低基础库可能无法读取 WebP 尺寸，继续交给服务端校验。
		return null
	}
}

async function compressImage(path) {
	if (typeof uni.compressImage !== 'function') return path
	const options = buildCompressionOptions(path, await readImageInfo(path))
	try {
		const result = await callUni('compressImage', options)
		return result.tempFilePath || path
	} catch (error) {
		return path
	}
}

async function offerPermissionRecovery() {
	const result = await callUni('showModal', {
		title: '需要照片权限',
		content: '请在设置中允许访问相机或相册后重试',
		confirmText: '去设置'
	})
	if (result.confirm && typeof uni.openSetting === 'function') await callUni('openSetting', {})
}

export async function chooseRecognitionImage(sourceType) {
	try {
		const result = await callUni('chooseImage', {
			count: 1,
			sourceType: [sourceType === 'camera' ? 'camera' : 'album'],
			sizeType: ['compressed']
		})
		return result.tempFilePaths && result.tempFilePaths[0] ? result.tempFilePaths[0] : ''
	} catch (error) {
		const message = String((error && (error.errMsg || error.message)) || '')
		if (/cancel/i.test(message)) return ''
		if (/auth|permission|authorize/i.test(message)) {
			await offerPermissionRecovery()
			return ''
		}
		throw new Error('无法读取照片，请重新选择')
	}
}

export async function validateAndCompressImage(path) {
	const fileInfo = await callUni('getFileInfo', { filePath: path })
	if (fileInfo.size > MAX_IMAGE_BYTES) throw new Error('图片不能超过 10 MB')
	return compressImage(path)
}
