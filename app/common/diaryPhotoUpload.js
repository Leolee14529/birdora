import { uploadFile } from './request.js'

export const MAX_DIARY_PHOTOS = 9

export async function uploadDiaryPhotos(paths = [], assertSession = () => {}) {
	const photos = [...new Set(paths.filter(Boolean))]
	if (photos.length > MAX_DIARY_PHOTOS) throw new Error('一次最多添加 9 张照片')
	const mediaIds = []
	for (const path of photos) {
		assertSession()
		const media = await uploadFile('/media/upload', path, { purpose: 'diary-draft' })
		assertSession()
		const id = Number(media && media.id)
		if (!Number.isInteger(id) || id <= 0) throw new Error('照片上传结果无效，请重试')
		mediaIds.push(id)
	}
	return mediaIds
}
