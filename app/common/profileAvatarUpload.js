import { uploadFile } from '@/common/request.js'

export async function uploadProfileAvatar(path, assertSession = () => {}) {
	assertSession()
	const media = await uploadFile('/media/upload', path, { purpose: 'avatar-draft' })
	assertSession()
	return media
}
