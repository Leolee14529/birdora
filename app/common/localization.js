const STORAGE_KEY = 'birdora:locale'

export const DEFAULT_LOCALE = 'zh-CN'
export const SUPPORTED_LOCALES = Object.freeze(['zh-CN', 'en-US'])

const MESSAGES = Object.freeze({
	'zh-CN': {
		species: {
			common: {
				missingValue: '暂无资料',
				missingScientificName: '学名待补充'
			},
			list: {
				title: '鸟类百科',
				kicker: 'BIRD GUIDE',
				introTitle: '从名字开始，\n认识身边的鸟',
				introDescription: '鸟种资料来自 Birdora 服务器目录，可按中文名或学名搜索。暂无对应照片时显示品牌图标，避免错配鸟种。',
				searchPlaceholder: '搜索中文名或学名',
				clear: '清除',
				search: '搜索',
				searchResults: '搜索结果',
				directory: '鸟种目录',
				speciesCount: '{count} 种',
				loading: '正在读取鸟种目录…',
				loadError: '鸟种目录加载失败',
				retry: '重新加载',
				empty: '没有找到匹配的鸟种',
				emptyHint: '试试更短的中文名或学名。',
				missingTaxonomy: '分类资料待补充',
				details: '详情',
				loadingMore: '正在加载…',
				loadMore: '继续加载（已显示 {shown}/{total}）',
				loadMoreError: '加载更多失败'
			},
			detail: {
				title: '鸟种资料',
				loading: '正在读取鸟种资料…',
				loadError: '鸟种资料加载失败',
				retry: '重新加载',
				kicker: 'BIRD SPECIES',
				imageCreditTitle: '照片署名',
				imageAuthor: '摄影',
				imageSource: '图片来源',
				imageLicense: '许可证',
				imageLicenseUrl: '许可证链接',
				sourceTitle: '资料说明',
				sourceDescription: '当前展示服务器鸟种目录中的分类信息，不补写未经核实的习性、分布或保护等级。',
				identify: '用照片识别鸟种',
				missingId: '缺少鸟种编号',
				taxonomy: { commonName: '中文名', scientificName: '学名', family: '科', order: '目', speciesCode: '物种编码' }
			}
		}
	},
	'en-US': {
		species: {
			common: {
				missingValue: 'Not available',
				missingScientificName: 'Scientific name unavailable'
			},
			list: {
				title: 'Bird Guide',
				kicker: 'BIRD GUIDE',
				introTitle: 'Start with a name,\nmeet the birds around you',
				introDescription: 'Species data comes from the Birdora directory. Search by common or scientific name. A brand mark replaces unverified photos.',
				searchPlaceholder: 'Common or scientific name',
				clear: 'Clear',
				search: 'Search',
				searchResults: 'Search results',
				directory: 'Bird directory',
				speciesCount: '{count} species',
				loading: 'Loading the bird directory…',
				loadError: 'Could not load the bird directory',
				retry: 'Try again',
				empty: 'No matching birds found',
				emptyHint: 'Try a shorter common or scientific name.',
				missingTaxonomy: 'Taxonomy unavailable',
				details: 'Details',
				loadingMore: 'Loading…',
				loadMore: 'Load more ({shown}/{total})',
				loadMoreError: 'Could not load more birds'
			},
			detail: {
				title: 'Bird Profile',
				loading: 'Loading bird profile…',
				loadError: 'Could not load this bird profile',
				retry: 'Try again',
				kicker: 'BIRD SPECIES',
				imageCreditTitle: 'Photo credit',
				imageAuthor: 'Photographer',
				imageSource: 'Image source',
				imageLicense: 'License',
				imageLicenseUrl: 'License URL',
				sourceTitle: 'Data note',
				sourceDescription: 'This page shows taxonomy from the Birdora directory. Unverified behavior, distribution, and conservation details are not added.',
				identify: 'Identify from a photo',
				missingId: 'Missing species ID',
				taxonomy: { commonName: 'Common name', scientificName: 'Scientific name', family: 'Family', order: 'Order', speciesCode: 'Species code' }
			}
		}
	}
})

export function normalizeLocale(locale) {
	return String(locale || '').toLowerCase().startsWith('en') ? 'en-US' : DEFAULT_LOCALE
}

export function getAppLocale() {
	if (typeof uni === 'undefined' || typeof uni.getStorageSync !== 'function') return DEFAULT_LOCALE
	return normalizeLocale(uni.getStorageSync(STORAGE_KEY))
}

export function setAppLocale(locale) {
	const normalized = normalizeLocale(locale)
	if (typeof uni !== 'undefined' && typeof uni.setStorageSync === 'function') uni.setStorageSync(STORAGE_KEY, normalized)
	return normalized
}

export function getSpeciesCopy(locale = getAppLocale()) {
	return MESSAGES[normalizeLocale(locale)].species
}

export function formatCopy(template, values = {}) {
	return String(template || '').replace(/\{(\w+)\}/g, (match, key) => values[key] == null ? match : values[key])
}
