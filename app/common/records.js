// 观测记录（观鸟日记）数据层：GET /observations，按日期分组 + 按 tab 过滤
// 接后端只改这一层，页面/组件不动
import { get } from './request.js'

const FALLBACK_IMG = '/static/birdora/bird-post.jpg'

function pad(n) {
  return String(n).padStart(2, '0')
}

function timeOf(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// 今天 / 昨天 / MM-DD
function dayLabel(iso) {
  if (!iso) return '更早'
  const d = new Date(iso)
  const now = new Date()
  const ymd = (x) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  if (ymd(d) === ymd(now)) return '今天'
  if (ymd(d) === ymd(yesterday)) return '昨天'
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// 后端 observation → 列表项（RecordGroup 用的字段）
function toRecord(obs) {
  return {
    id: obs.id,
    time: timeOf(obs.observedAt || obs.createdAt),
    name: obs.species ? obs.species.comName : '未识别',
    location: obs.locationName || '未知地点',
    image: (obs.mediaAssets && obs.mediaAssets[0] && obs.mediaAssets[0].url) || FALLBACK_IMG
  }
}

// tab: 全部 / 已识别 / 未识别 / 收藏，返回 [{ title, records: [] }]
export async function fetchRecordGroups(tab = '全部') {
  const data = await get('/observations', { size: 100 })
  let list = data.items || []
  if (tab === '已识别') list = list.filter((o) => o.speciesId)
  else if (tab === '未识别') list = list.filter((o) => !o.speciesId)
  else if (tab === '收藏') list = [] // 后端列表暂未返回收藏标记

  const order = []
  const map = {}
  for (const o of list) {
    const label = dayLabel(o.observedAt || o.createdAt)
    if (!map[label]) {
      map[label] = []
      order.push(label)
    }
    map[label].push(toRecord(o))
  }
  return order.map((title) => ({ title, records: map[title] }))
}
