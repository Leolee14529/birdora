import { get, toApiUrl } from './request.js'

const GENERIC_SPECIES_IMAGE = '/static/birdora/ui-bird-logo.png'
const TRUSTED_PHOTO_PATH = /^\/(?:api\/)?species\/[1-9]\d*\/photo(?:\?v=[a-f0-9]{1,64})?$/
const VERIFIED_SPECIES_IMAGES = Object.freeze({
	'棕背伯劳': '/static/birdora/home-shrike.jpg',
	'lanius schach': '/static/birdora/home-shrike.jpg',
	'普通翠鸟': '/static/birdora/home-kingfisher.jpg',
	'alcedo atthis': '/static/birdora/home-kingfisher.jpg',
	'白鹭': '/static/birdora/home-egret.jpg',
	'egretta garzetta': '/static/birdora/home-egret.jpg'
})

function cleanText(value) {
	return typeof value === 'string' ? value.trim() : ''
}

function normalizeImageAttribution(value) {
	const attribution = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
	return {
		author: cleanText(attribution.author),
		sourceUrl: cleanText(attribution.sourceUrl),
		licenseCode: cleanText(attribution.licenseCode),
		licenseUrl: cleanText(attribution.licenseUrl)
	}
}

function verifiedSpeciesImage(species) {
	const name = cleanText(species && (species.comName || species.name)).toLowerCase()
	const latin = cleanText(species && (species.sciName || species.latin)).toLowerCase()
	return VERIFIED_SPECIES_IMAGES[name] || VERIFIED_SPECIES_IMAGES[latin] || GENERIC_SPECIES_IMAGE
}

function remoteSpeciesImage(species) {
	const imageUrl = cleanText(species && species.imageUrl)
	if (!TRUSTED_PHOTO_PATH.test(imageUrl)) return ''
	return toApiUrl(imageUrl)
}

function resolveSpeciesImage(species) {
	const remoteImage = remoteSpeciesImage(species)
	const verifiedImage = verifiedSpeciesImage(species)
	const hasVerifiedImage = verifiedImage !== GENERIC_SPECIES_IMAGE
	if (remoteImage) {
		return {
			image: remoteImage,
			fallbackImage: hasVerifiedImage ? verifiedImage : '',
			hasPhoto: true,
			remote: true
		}
	}
	return { image: verifiedImage, fallbackImage: '', hasPhoto: hasVerifiedImage, remote: false }
}

export function speciesImage(species) {
	return resolveSpeciesImage(species).image
}

export function hasSpeciesPhoto(species) {
	return resolveSpeciesImage(species).hasPhoto
}

export function toSpeciesCard(species = {}) {
	const resolved = resolveSpeciesImage(species)
	return {
		...species,
		image: resolved.image,
		fallbackImage: resolved.fallbackImage,
		hasSpeciesPhoto: resolved.hasPhoto,
		hasRemotePhoto: resolved.remote,
		imageAttribution: normalizeImageAttribution(species.imageAttribution),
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
	return toSpeciesCard(species)
}
