import { BASE_URL } from '@/common/request.js'
import { fallbackPosts } from './fallbackPosts.js'

const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, '')
const DEFAULT_COVER = '/static/birdora/bird-post.jpg'
const DEFAULT_AVATAR = '/static/birdora/ui-bird-logo.png'

/**
 * @typedef {Object} PostViewModel
 * @property {string} id
 * @property {string} title
 * @property {string} content
 * @property {string} coverUrl
 * @property {string} authorName
 * @property {string} avatarUrl
 * @property {string=} speciesName
 * @property {string=} locationName
 * @property {number} likeCount
 * @property {string} createdAt
 * @property {number=} imageRatio
 */

function normalizeUrl(url, fallback) {
	if (!url) return fallback
	if (/^https?:\/\//i.test(url) || url.startsWith('/static/') || url.startsWith('wxfile://')) return url
	if (url.startsWith('/api/')) return API_ORIGIN + url
	return API_ORIGIN + (url.startsWith('/') ? url : `/${url}`)
}

function pickMedia(raw) {
	const media = raw && raw.mediaAssets && raw.mediaAssets[0]
	return raw.coverUrl || raw.cover || raw.image || raw.imageUrl || (media && (media.publicUrl || media.url))
}

function formatDate(value) {
	if (!value) return ''
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return String(value)
	const pad = (n) => String(n).padStart(2, '0')
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// The mapper is the boundary between backend fields and frontend UI fields.
// If the backend shape changes later, update this file instead of page/components.
export function mapPostToViewModel(raw) {
	const author = raw.author || raw.user || {}
	const species = raw.species || {}
	const id = raw.id == null ? `post-${Date.now()}` : String(raw.id)
	return {
		id,
		title: raw.title || raw.summary || raw.content || '未命名观鸟笔记',
		content: raw.content || raw.note || raw.body || '',
		coverUrl: normalizeUrl(pickMedia(raw), DEFAULT_COVER),
		authorName: author.nickname || author.name || raw.authorName || 'Birdora 本地精选',
		avatarUrl: normalizeUrl(author.avatarUrl || raw.avatarUrl, DEFAULT_AVATAR),
		speciesName: species.comName || species.name || raw.speciesName || '',
		locationName: raw.locationName || raw.location || '',
		likeCount: Number(raw.likeCount || raw.likes || 0),
		createdAt: formatDate(raw.createdAt || raw.publishedAt),
		imageRatio: Number(raw.imageRatio || raw.coverRatio || 1.2)
	}
}

export function mapPostListToViewModels(data) {
	const list = Array.isArray(data) ? data : (data && (data.items || data.posts || data.list)) || []
	return list.map(mapPostToViewModel).filter((post) => post.id && post.coverUrl)
}

export function getFallbackPostViewModels() {
	return fallbackPosts.map(mapPostToViewModel)
}
