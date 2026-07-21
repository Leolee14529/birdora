import { del, get, post, put, toApiUrl } from './request.js'

const FALLBACK_IMAGE = '/static/birdora/diary-placeholder.svg'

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

function filterDiaryItems(list, tab) {
	if (tab === '已确认') return list.filter((item) => item.status === 'confirmed' && item.speciesId)
	if (tab === '待确认') return list.filter((item) => item.status !== 'confirmed' || !item.speciesId)
	return list
}

export function groupDiaryEntries(entries = []) {
	const titles = []
	const groups = {}
	for (const entry of entries) {
		if (!groups[entry.day]) {
			groups[entry.day] = []
			titles.push(entry.day)
		}
		groups[entry.day].push(entry)
	}
	return titles.map((title) => ({ title, records: groups[title] }))
}

export async function fetchDiaryPage(tab = '全部', page = 1, size = 50) {
	const params = { page, size }
	if (tab === '已确认') params.status = 'confirmed'
	const data = await get('/observations', params)
	const source = data.items || []
	return {
		entries: filterDiaryItems(source, tab).map(toDiaryEntry),
		loadedCount: source.length,
		page: Number(data.page || page),
		size: Number(data.size || size),
		total: Number(data.total || 0)
	}
}

export async function fetchDiaryGroups(tab = '全部') {
	const data = await fetchDiaryPage(tab, 1, 100)
	return groupDiaryEntries(data.entries)
}

export function createDiaryEntry(input) {
	const speciesId = Number(input.speciesId)
	const selectedSpeciesId = Number.isInteger(speciesId) && speciesId > 0 ? speciesId : null
	const mediaIds = [...new Set((input.mediaIds || []).map(Number))]
		.filter((id) => Number.isInteger(id) && id > 0)
		.slice(0, 9)
	return post('/observations', {
		title: input.speciesName.trim(),
		speciesId: selectedSpeciesId,
		observedAt: input.observedAt,
		locationName: input.locationName.trim() || null,
		note: input.note.trim() || null,
		status: selectedSpeciesId ? 'confirmed' : 'pending',
		source: 'manual',
		mediaIds
	})
}

export async function searchDiarySpecies(keyword) {
	const value = String(keyword || '').trim()
	if (!value) return []
	const data = await get('/species', { keyword: value, size: 6 })
	return data.items || []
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
