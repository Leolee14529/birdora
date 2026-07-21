import { get } from './request.js'

const GENERIC_SPECIES_IMAGE = '/static/birdora/ui-bird-logo.png'

export function speciesImage(species, index = 0) {
	const name = String(species && (species.comName || species.name) || '').toLowerCase()
	const latin = String(species && (species.sciName || species.latin) || '').toLowerCase()
	if (/翠鸟/.test(name) || latin === 'alcedo atthis') return '/static/birdora/home-kingfisher.jpg'
	if (/白鹭/.test(name) || latin === 'egretta garzetta') return '/static/birdora/home-egret.jpg'
	if (/棕背伯劳/.test(name) || latin === 'lanius schach') return '/static/birdora/home-shrike.jpg'
	return GENERIC_SPECIES_IMAGE
}

export function hasSpeciesPhoto(species) {
	return speciesImage(species) !== GENERIC_SPECIES_IMAGE
}

function toSpeciesCard(species, index) {
	return {
		...species,
		image: speciesImage(species, index),
		hasSpeciesPhoto: hasSpeciesPhoto(species),
		name: species.comName || species.sciName || '未命名鸟种',
		latin: species.sciName || ''
	}
}

export async function fetchSpeciesList(keyword = '', page = 1, size = 30) {
	const params = { page, size }
	if (keyword) params.keyword = keyword
	const data = await get('/species', params)
	return {
		items: (data.items || []).map(toSpeciesCard),
		total: Number(data.total || 0),
		page: Number(data.page || page),
		size: Number(data.size || size)
	}
}

export async function fetchSpeciesDetail(id) {
	const species = await get('/species/' + id)
	return toSpeciesCard(species, 0)
}
