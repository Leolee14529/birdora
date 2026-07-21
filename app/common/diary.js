import { del, get, put, toApiUrl } from './request.js'

const FALLBACK_IMAGE = '/static/birdora/bird-post.jpg'

function pad(value) {
	return String(value).padStart(2, '0')
}

function validDate(value) {
	const date = value ? new Date(value) : new Date()
	return Number.isNaN(date.getTime()) ? new Date() : date
}

function dateKey(value) {
	const date = validDate(value)
	return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
}

function dayLabel(value) {
	const date = validDate(value)
	const now = new Date()
	const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
	if (dateKey(date) === dateKey(now)) return '今天'
	if (dateKey(date) === dateKey(yesterday)) return '昨天'
	return date.getFullYear() + '年' + pad(date.getMonth() + 1) + '月' + pad(date.getDate()) + '日'
}

function mediaUrl(observation) {
	const media = observation.mediaAssets && observation.mediaAssets[0]
	return media && media.url ? toApiUrl(media.url) : FALLBACK_IMAGE
}

export function toDiaryEntry(observation) {
	const observedAt = observation.observedAt || observation.createdAt
	const date = validDate(observedAt)
	const species = observation.species || null
	return {
		...observation,
		name: species ? species.comName : (observation.title || '待确认鸟种'),
		latin: species && species.sciName ? species.sciName : '',
		location: observation.locationName || '未记录地点',
		image: mediaUrl(observation),
		time: pad(date.getHours()) + ':' + pad(date.getMinutes()),
		day: dayLabel(observedAt),
		dateText: date.getFullYear() + '年' + pad(date.getMonth() + 1) + '月' + pad(date.getDate()) + '日 ' + pad(date.getHours()) + ':' + pad(date.getMinutes()),
		confirmed: observation.status === 'confirmed' && Boolean(observation.speciesId)
	}
}

export async function fetchDiaryGroups(tab = '全部') {
	const data = await get('/observations', { size: 100 })
	let list = data.items || []
	if (tab === '已确认') list = list.filter((item) => item.status === 'confirmed' && item.speciesId)
	if (tab === '待确认') list = list.filter((item) => item.status !== 'confirmed' || !item.speciesId)

	const titles = []
	const groups = {}
	for (const observation of list) {
		const entry = toDiaryEntry(observation)
		if (!groups[entry.day]) {
			groups[entry.day] = []
			titles.push(entry.day)
		}
		groups[entry.day].push(entry)
	}
	return titles.map((title) => ({ title, records: groups[title] }))
}

export async function fetchDiaryDetail(id) {
	return toDiaryEntry(await get('/observations/' + id))
}

export function saveDiaryEntry(id, patch) {
	return put('/observations/' + id, patch)
}

export function deleteDiaryEntry(id) {
	return del('/observations/' + id)
}
