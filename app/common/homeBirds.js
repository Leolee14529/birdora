// 首页「热门鸟种」横滑列表数据层。
// 数据来自后端 /species/hot；接后端只换这一层，页面/组件不动。
// 服务端 imageUrl 优先；无远程图时复用百科的已核对本地图/剪影规则。
import { get } from './request.js'
import { toSpeciesCard } from './species.js'

// 离线 / 接口失败时的兜底数据，保证首页不空白
export const fallbackBirds = [
	{ comName: '棕背伯劳', sciName: 'Lanius schach' },
	{ comName: '普通翠鸟', sciName: 'Alcedo atthis' },
	{ comName: '白鹭', sciName: 'Egretta garzetta' }
].map(toSpeciesCard)

// 拉取热门鸟种；失败抛错，由页面决定是否用兜底
export async function fetchHotBirds() {
	const list = await get('/species/hot')
	return (list || []).map(toSpeciesCard)
}
