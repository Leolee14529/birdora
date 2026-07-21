const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')
const read = (relativePath) => fs.readFileSync(path.join(appRoot, relativePath), 'utf8')

function loadSpecies(overrides = {}) {
	let source = read('common/species.js')
	source = source.replace(
		/import \{ get, toApiUrl \} from '\.\/request\.js'/,
		'const { get, toApiUrl } = __deps'
	)
	source = source.replace(/\bexport\s+(?=(?:const|function|async\s+function)\b)/g, '')
	source += '\nmodule.exports = { speciesImage, hasSpeciesPhoto, toSpeciesCard, fetchSpeciesList, fetchSpeciesDetail }\n'
	const module = { exports: {} }
	const deps = {
		get: async () => ({}),
		toApiUrl: (value) => /^https?:\/\//i.test(value) ? value : `https://api.example.test${value}`,
		...overrides
	}
	new Function('__deps', 'module', 'exports', source)(deps, module, module.exports)
	return module.exports
}

test('same-origin species photo route wins, is normalized, and keeps its credit', () => {
	const species = loadSpecies()
	const card = species.toSpeciesCard({
		id: 1,
		comName: '白鹭',
		sciName: 'Egretta garzetta',
		imageUrl: ' /species/1/photo?v=abc123 ',
		imageAttribution: {
			author: ' 李明 ',
			sourceUrl: ' https://photos.example.test/egret ',
			licenseCode: ' CC BY 4.0 ',
			licenseUrl: ' https://creativecommons.org/licenses/by/4.0/ '
		}
	})

	assert.equal(card.image, 'https://api.example.test/species/1/photo?v=abc123')
	assert.equal(card.fallbackImage, '/static/birdora/home-egret.jpg')
	assert.equal(card.hasSpeciesPhoto, true)
	assert.equal(card.hasRemotePhoto, true)
	assert.deepEqual(card.imageAttribution, {
		author: '李明',
		sourceUrl: 'https://photos.example.test/egret',
		licenseCode: 'CC BY 4.0',
		licenseUrl: 'https://creativecommons.org/licenses/by/4.0/'
	})
	assert.equal(species.speciesImage({ comName: '白鹭', imageUrl: 'https://cdn.example.test/remote.jpg' }), '/static/birdora/home-egret.jpg')
	assert.equal(species.hasSpeciesPhoto({ imageUrl: 'https://evil.example/api/species/1/photo' }), false)
})

test('missing remote photos fall back to verified local images and then the silhouette', () => {
	const species = loadSpecies()
	const verified = species.toSpeciesCard({ comName: '普通翠鸟', sciName: 'Alcedo atthis' })
	const unknown = species.toSpeciesCard({ comName: '无本地图片鸟种', sciName: 'Avis incognita' })

	assert.equal(verified.image, '/static/birdora/home-kingfisher.jpg')
	assert.equal(verified.hasSpeciesPhoto, true)
	assert.equal(verified.hasRemotePhoto, false)
	assert.equal(unknown.image, '/static/birdora/ui-bird-logo.png')
	assert.equal(unknown.hasSpeciesPhoto, false)
	assert.deepEqual(unknown.imageAttribution, { author: '', sourceUrl: '', licenseCode: '', licenseUrl: '' })
	assert.equal(species.hasSpeciesPhoto({ imageUrl: '/species/2/photo?v=def456' }), true)
})

test('home, directory and detail share the adapter and reliable image component', () => {
	const home = read('common/homeBirds.js')
	const list = read('subpackages/species/index.vue')
	const detail = read('subpackages/species/detail.vue')
	const image = read('components/common/SpeciesImage.vue')
	const localization = read('common/localization.js')

	assert.match(home, /import \{ toSpeciesCard \} from '\.\/species\.js'/)
	assert.equal((home.match(/\.map\(toSpeciesCard\)/g) || []).length, 2)
	assert.match(list, /:src="species\.image"[\s\S]+:fallback-src="species\.fallbackImage"/)
	assert.match(detail, /:src="species\.image"[\s\S]+:fallback-src="species\.fallbackImage"/)
	assert.match(image, /@error="handleError"/)
	assert.match(image, /@load="handleLoad"/)
	assert.match(image, /this\.useFallback = true/)
	assert.match(detail, /photoImageState === 'primary'[\s\S]+species\.hasRemotePhoto/)
	for (const [copyKey, field] of [
		['imageAuthor', 'author'],
		['imageSource', 'sourceUrl'],
		['imageLicense', 'licenseCode'],
		['imageLicenseUrl', 'licenseUrl']
	]) {
		assert.match(detail, new RegExp(`copy\\.detail\\.${copyKey}[\\s\\S]+species\\.imageAttribution\\.${field}`))
	}
	assert.equal((localization.match(/imageCreditTitle:/g) || []).length, 2)
})
