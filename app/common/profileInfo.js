import { fetchProfile, fetchStats } from './user.js'

// 初始模型不携带演示身份或统计；登录后再由缓存/API 填充。
export const profile = {
	name: '',
	level: '',
	id: '',
	avatar: '/static/birdora/profile-avatar.webp',
	camera: '/static/birdora/profile-camera.webp'
}

export const profileRows = [
	{ key: 'publicId', label: '公开 ID', value: '未设置', editor: 'text' },
	{ key: 'nickname', label: '昵称', value: '未设置', editor: 'text' },
	{ key: 'gender', label: '性别', value: '未设置', editor: 'gender' },
	{ key: 'birthday', label: '生日', value: '未设置', editor: 'date' },
	{ key: 'region', label: '地区', value: '未设置', editor: 'region' },
	{ key: 'signature', label: '个性签名', value: '未设置', editor: 'text' }
]

export const profileStats = []

// 后端 user → 个人信息页的 profile/rows/stats 结构
function dateOnly(iso) {
	return iso ? String(iso).slice(0, 10) : '未设置'
}

function statValue(value) {
	return value === undefined || value === null ? '--' : String(value)
}

// 向后端拉个人信息：GET /users/me + /users/me/stats，组装成页面要的三块
export function buildProfileInfo(u, s = {}) {
	return {
		profile: {
			name: u.nickname || u.email || '未设置昵称',
			level: u.level === undefined || u.level === null ? '' : `Lv.${u.level}`,
			id: u.publicId || String(u.id || ''),
			avatar: u.avatarUrl || profile.avatar,
			camera: profile.camera
		},
		rows: [
			{ key: 'publicId', label: '公开 ID', value: u.publicId || '未设置', editor: 'text' },
			{ key: 'nickname', label: '昵称', value: u.nickname || '未设置', editor: 'text' },
			{ key: 'gender', label: '性别', value: u.gender || '未设置', editor: 'gender' },
			{ key: 'birthday', label: '生日', value: dateOnly(u.birthday), editor: 'date' },
			{ key: 'region', label: '地区', value: u.region || '未设置', editor: 'region' },
			{ key: 'signature', label: '个性签名', value: u.signature || '未设置', editor: 'text' }
		],
		stats: [
			{ value: statValue(s.observations), label: '观测记录' },
			{ value: statValue(s.species), label: '总种' },
			{ value: statValue(s.favorites), label: '收藏' },
			{ value: statValue(s.achievements), label: '成就' }
		],
		rawStats: s
	}
}

export async function fetchProfileInfo() {
	const [u, s] = await Promise.all([fetchProfile(), fetchStats()])
	return buildProfileInfo(u, s)
}
