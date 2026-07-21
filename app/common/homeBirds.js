// 首页「热门鸟种」横滑列表数据层。
// 数据来自后端 /species/hot；接后端只换这一层，页面/组件不动。
// 注意：后端鸟种字典（eBird 分类库）暂无图片字段。
// 仅为已核对的鸟种使用对应本地图，其他鸟种显示中性字母占位，避免图文错配。
import { get } from './request.js'
import { hasSpeciesPhoto, speciesImage } from './species.js'

// 已核对名称与内容一致的本地鸟图
const PLACEHOLDER_IMAGES = [
	'/static/birdora/home-shrike.jpg',
	'/static/birdora/home-kingfisher.jpg',
	'/static/birdora/home-egret.jpg'
]

// 离线 / 接口失败时的兜底数据，保证首页不空白
export const fallbackBirds = [
	{ name: '棕背伯劳', latin: 'Lanius schach', image: PLACEHOLDER_IMAGES[0], hasSpeciesPhoto: true },
	{ name: '普通翠鸟', latin: 'Alcedo atthis', image: PLACEHOLDER_IMAGES[1], hasSpeciesPhoto: true },
	{ name: '白鹭', latin: 'Egretta garzetta', image: PLACEHOLDER_IMAGES[2], hasSpeciesPhoto: true }
]

// 后端 species → 首页卡片字段（name 中文名 / latin 学名 / image 已核对图片或中性占位）
function toCard(sp) {
	return {
		id: sp.id,
		name: sp.comName || sp.sciName || '未知鸟种',
		latin: sp.sciName || '',
		image: speciesImage(sp),
		hasSpeciesPhoto: hasSpeciesPhoto(sp)
	}
}

// 拉取热门鸟种；失败抛错，由页面决定是否用兜底
export async function fetchHotBirds() {
	const list = await get('/species/hot')
	return (list || []).map(toCard)
}
