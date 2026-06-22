// 首页「热门鸟种」横滑列表数据层。
// 数据来自后端 /species/hot；接后端只换这一层，页面/组件不动。
// 注意：后端鸟种字典（eBird 分类库）暂无图片字段，先用本地静态图占位，
// 以后给 species 表加 imageUrl 字段后，这里改成读 sp.imageUrl 即可。
import { get } from './request.js'

// 占位图（后端鸟种暂无图，按序循环）
const PLACEHOLDER_IMAGES = [
	'/static/birdora/home-shrike.jpg',
	'/static/birdora/home-kingfisher.jpg',
	'/static/birdora/home-egret.jpg'
]

function safeText(value) {
	return typeof value === 'string' ? value.trim() : ''
}

// 离线 / 接口失败时的兜底数据，保证首页不空白
export const fallbackBirds = [
	{ name: '棕背伯劳', latin: 'Lanius schach', image: PLACEHOLDER_IMAGES[0] },
	{ name: '普通翠鸟', latin: 'Alcedo atthis', image: PLACEHOLDER_IMAGES[1] },
	{ name: '白鹭', latin: 'Egretta garzetta', image: PLACEHOLDER_IMAGES[2] }
]

// 后端 species → 首页卡片字段（name 中文名 / latin 学名 / image 占位图）
function toCard(sp = {}, i = 0) {
	const latin = safeText(sp.sciName)
	const placeholder = PLACEHOLDER_IMAGES[i % PLACEHOLDER_IMAGES.length] || PLACEHOLDER_IMAGES[0]
	return {
		id: sp.id,
		name: safeText(sp.comName) || latin || '未知鸟种',
		latin,
		image: safeText(sp.imageUrl) || placeholder
	}
}

// 拉取热门鸟种；失败抛错，由页面决定是否用兜底
export async function fetchHotBirds() {
	const list = await get('/species/hot')
	return (list || []).map(toCard)
}
