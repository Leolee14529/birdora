import { fetchProfile, fetchStats } from './user.js'

// 以下为后端不可用时的静态兜底（页面先用它即时渲染，再用接口刷新）
export const profile = {
	name: '观鸟爱好者',
	level: 'Lv.6 观鸟达人',
	id: 'BIRDORA_USER_000001',
	avatar: '/static/birdora/profile-avatar.webp',
	camera: '/static/birdora/profile-camera.webp'
}

export const profileRows = [
	{ key: 'publicId', label: '公开 ID', value: 'birdora-demo', editor: 'text' },
	{ key: 'nickname', label: '昵称', value: '观鸟爱好者', editor: 'text' },
	{ key: 'level', label: '等级', value: '1', editor: 'number' },
	{ key: 'gender', label: '性别', value: '未设置', editor: 'gender' },
	{ key: 'birthday', label: '生日', value: '未设置', editor: 'date' },
	{ key: 'region', label: '地区', value: '未设置', editor: 'region' },
	{ key: 'signature', label: '个性签名', value: '未设置', editor: 'text' },
	{ key: 'joinedAt', label: '加入时间', value: '2023-03-15', editor: 'date' }
]

export const profileStats = [
	{ value: '128', label: '观测记录' },
	{ value: '86', label: '总种' },
	{ value: '45', label: '收藏' },
	{ value: '16', label: '成就' }
]

// 后端 user → 个人信息页的 profile/rows/stats 结构
function dateOnly(iso) {
	return iso ? String(iso).slice(0, 10) : '未设置'
}

// 向后端拉个人信息：GET /users/me + /users/me/stats，组装成页面要的三块
export function buildProfileInfo(u, s = {}) {
	return {
		profile: {
			name: u.nickname || '观鸟爱好者',
			level: `Lv.${u.level || 1}`,
			id: u.publicId || String(u.id || ''),
			avatar: u.avatarUrl || profile.avatar,
			camera: profile.camera
		},
		rows: [
			{ key: 'publicId', label: '公开 ID', value: u.publicId || '未设置', editor: 'text' },
			{ key: 'nickname', label: '昵称', value: u.nickname || '未设置', editor: 'text' },
			{ key: 'level', label: '等级', value: String(u.level || 1), editor: 'number' },
			{ key: 'gender', label: '性别', value: u.gender || '未设置', editor: 'gender' },
			{ key: 'birthday', label: '生日', value: dateOnly(u.birthday), editor: 'date' },
			{ key: 'region', label: '地区', value: u.region || '未设置', editor: 'region' },
			{ key: 'signature', label: '个性签名', value: u.signature || '未设置', editor: 'text' },
			{ key: 'joinedAt', label: '加入时间', value: dateOnly(u.joinedAt || u.createdAt), editor: 'date' }
		],
		stats: [
			{ value: String(s.observations ?? 0), label: '观测记录' },
			{ value: String(s.species ?? 0), label: '总种' },
			{ value: String(s.favorites ?? 0), label: '收藏' },
			{ value: String(s.achievements ?? 0), label: '成就' }
		],
		rawStats: s
	}
}

export async function fetchProfileInfo() {
	const [u, s] = await Promise.all([fetchProfile(), fetchStats()])
	return buildProfileInfo(u, s)
}
