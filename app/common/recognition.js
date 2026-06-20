import { get, post, uploadFile, toApiUrl } from './request.js'

export async function uploadRecognitionImage(filePath) {
  const media = await uploadFile('/media/upload', filePath, { purpose: 'recognition' })
  return { ...media, publicUrl: toApiUrl(media.publicUrl) }
}

export const getCapabilities = () => get('/capabilities')

export const createRecognition = (mediaId) => post('/recognitions', { mediaId })
export const getRecognition = (id) => get(`/recognitions/${id}`)
export const retryRecognition = (id) => post(`/recognitions/${id}/retry`, {})
export const confirmRecognition = (id, speciesId) => post(`/recognitions/${id}/confirm`, { speciesId })
export async function searchSpecies(keyword) {
  const data = await get('/species', { keyword, size: 20 })
  return data.items || []
}
