import { get, put, toApiUrl } from './request.js'

const REVIEW_ASSET_ROOT = '/subpackages/assets/static/birdora/review'

// 复盘页装饰资源与无媒体记录的兜底图均由复盘分包持有。
export const reviewImages = {
  hero: `${REVIEW_ASSET_ROOT}/review-hero.jpg`,
  fallback: `${REVIEW_ASSET_ROOT}/review-thumb-1.jpg`
}

export async function getReviewTasks() {
  const tasks = await get('/review-tasks')
  return Array.isArray(tasks) ? tasks : []
}

export async function toggleReviewTask(task) {
  const id = requirePositiveId(task && task.id, '复盘任务')
  return put(`/review-tasks/${id}`, { done: !task.done })
}

const DEFAULT_IMAGE = reviewImages.fallback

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
function mediaSummary(mediaAssets = []) {
  const images = mediaAssets.filter((item) => item.type === 'image').length
  const audios = mediaAssets.filter((item) => item.type === 'audio').length
  const parts = []
  if (images) parts.push(`照片 ${images} 张`)
  if (audios) parts.push(`音频 ${audios} 段`)
  return parts.join('，') || '暂无关联素材'
}

function requirePositiveId(value, label = '记录') {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error(`${label}编号无效`)
  return id
}

export function toReviewRecord(obs = {}) {
  const mediaAssets = Array.isArray(obs.mediaAssets) ? obs.mediaAssets : []
  const mediaUrl = mediaAssets[0] && mediaAssets[0].url
  return {
    id: obs.id,
    title: obs.title || '未命名观测',
    status: STATUS_CN[obs.status] || obs.status,
    time: formatTime(obs.observedAt || obs.createdAt),
    location: obs.locationName || '',
    species: obs.species ? obs.species.comName : '待确认',
    image: mediaUrl ? toApiUrl(mediaUrl) : DEFAULT_IMAGE,
    tags: obs.species ? [obs.species.comName] : [],
    note: obs.note || '',
    assets: mediaSummary(mediaAssets)
  }
}

export async function getReviewRecords() {
  const data = await get('/observations', { size: 50 })
  return (data.items || []).map(toReviewRecord)
}

export async function getReviewRecord(id) {
  const recordId = requirePositiveId(id)
  const obs = await get(`/observations/${recordId}`)
  return toReviewRecord(obs)
}

export async function saveReviewRecord(id, patch) {
  const recordId = requirePositiveId(id)
  const body = { ...patch }
  if (body.status) body.status = STATUS_EN[body.status] || body.status
  const obs = await put(`/observations/${recordId}`, body)
  return toReviewRecord(obs)
}
