import { get, put } from './request.js'

// 复盘页装饰资源（hero 图保留本地静态）
export const reviewImages = {
  hero: '/static/birdora/review/review-hero.jpg',
  thumbs: [
    '/static/birdora/review/review-thumb-1.jpg',
    '/static/birdora/review/review-thumb-2.jpg',
    '/static/birdora/review/review-thumb-3.jpg',
    '/static/birdora/review/review-thumb-4.jpg'
  ]
}

// 复盘待办默认种子：仅在未登录或网络不可用时作为离线兜底。
const DEFAULT_TASKS = [
  { title: '补充 3 条未命名鸟种', done: false },
  { title: '同步眼镜端 2 段音频', done: false },
  { title: '归档本周精选照片', done: true }
]

const TASKS_KEY = 'birdora_review_tasks'

function getLocalReviewTasks() {
  const saved = uni.getStorageSync(TASKS_KEY)
  if (saved && saved.length) return saved
  const seeded = DEFAULT_TASKS.map((t) => ({ ...t }))
  uni.setStorageSync(TASKS_KEY, seeded)
  return seeded
}

// 登录状态优先读取 PostgreSQL；失败时仍可使用本地离线待办。
export async function getReviewTasks() {
  try {
    const tasks = await get('/review-tasks')
    uni.setStorageSync(TASKS_KEY, tasks)
    return tasks
  } catch (error) {
    return getLocalReviewTasks()
  }
}

// 有后端 id 的待办写回 PostgreSQL；离线兜底项继续保存在本机。
export async function toggleReviewTask(task) {
  const nextDone = !task.done
  let updated = { ...task, done: nextDone }
  if (task.id) updated = await put(`/review-tasks/${task.id}`, { done: nextDone })
  const tasks = getLocalReviewTasks().map((item) =>
    (task.id ? item.id === task.id : item.title === task.title) ? updated : item
  )
  uni.setStorageSync(TASKS_KEY, tasks)
  return updated
}

const DEFAULT_IMAGE = reviewImages.thumbs[0]

// 后端状态枚举 ↔ 前端中文
const STATUS_CN = { pending: '待复盘', confirmed: '已确认', archived: '已归档', supplement: '待补充' }
const STATUS_EN = { 待复盘: 'pending', 已确认: 'confirmed', 已归档: 'archived', 待补充: 'supplement' }

function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${mm}-${dd} ${hh}:${mi}`
}

// 后端 observation → 前端 record（页面/组件用的字段结构）
function toRecord(obs) {
  return {
    id: obs.id,
    title: obs.title || '未命名观测',
    status: STATUS_CN[obs.status] || obs.status,
    time: formatTime(obs.observedAt || obs.createdAt),
    location: obs.locationName || '',
    species: obs.species ? obs.species.comName : '待确认',
    image: (obs.mediaAssets && obs.mediaAssets[0] && obs.mediaAssets[0].url) || DEFAULT_IMAGE,
    tags: obs.species ? [obs.species.comName] : [],
    note: obs.note || '',
    assets: ''
  }
}

export async function getReviewRecords() {
  const data = await get('/observations', { size: 50 })
  return (data.items || []).map(toRecord)
}

export async function getReviewRecord(id) {
  const obs = await get(`/observations/${id}`)
  return toRecord(obs)
}

export async function saveReviewRecord(id, patch) {
  const body = { ...patch }
  if (body.status) body.status = STATUS_EN[body.status] || body.status
  const obs = await put(`/observations/${id}`, body)
  return toRecord(obs)
}
