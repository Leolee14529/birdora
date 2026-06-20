import { get } from './request.js'

// 以下为后端不可用时的静态兜底
export const achievementSummary = {
	badge: '/static/birdora/achievement-badge-6.png',
	score: '0',
	total: '0'
}

export const recentAchievement = {
	badge: '/static/birdora/achievement-badge-2.png',
	title: '暂无获得成就',
	desc: '完成成就后将在这里展示',
	date: ''
}

export const achievementTabs = [
	{ key: 'all', label: '全部' },
	{ key: 'observe', label: '观测' },
	{ key: 'explore', label: '探索' },
	{ key: 'collect', label: '收藏' },
	{ key: 'other', label: '其他' }
]

export const achievementsByTab = {
	all: [
		{ badge: '/static/birdora/achievement-badge-5.png', title: '观鸟达人', desc: '记录 50 种不同的鸟类', progress: '0/50' },
		{ badge: '/static/birdora/achievement-badge-6.png', title: '持续观察者', desc: '连续观察 7 天', progress: '0/7' },
		{ badge: '/static/birdora/achievement-badge-3.png', title: '夜观爱好者', desc: '完成 5 次夜间观测', progress: '0/5' },
		{ badge: '/static/birdora/achievement-badge-4.png', title: '地图探索者', desc: '解锁 3 个离线地图', progress: '0/3' }
	],
	observe: [
		{ badge: '/static/birdora/achievement-badge-5.png', title: '观鸟达人', desc: '记录 50 种不同的鸟类', progress: '0/50' },
		{ badge: '/static/birdora/achievement-badge-6.png', title: '持续观察者', desc: '连续观察 7 天', progress: '0/7' }
	],
	explore: [
		{ badge: '/static/birdora/achievement-badge-4.png', title: '地图探索者', desc: '解锁 3 个离线地图', progress: '0/3' }
	],
	collect: [
		{ badge: '/static/birdora/achievement-badge-1.png', title: '藏品鉴赏家', desc: '收藏 20 张精彩识别记录', progress: '0/20' }
	],
	other: [
		{ badge: '/static/birdora/achievement-badge-3.png', title: '夜观爱好者', desc: '完成 5 次夜间观测', progress: '0/5' }
	]
}

const TAB_DEFS = [
	{ key: 'all', label: '全部' },
	{ key: 'observe', label: '观测' },
	{ key: 'explore', label: '探索' },
	{ key: 'collect', label: '收藏' },
	{ key: 'other', label: '其他' }
]

// 后端成就项 → 列表项；未解锁显示进度，已解锁显示"已获得"
function toItem(a) {
	return {
		badge: a.badgeUrl || '/static/birdora/achievement-badge-1.png',
		title: a.title,
		desc: a.description,
		progress: a.unlocked ? '已获得' : `${a.progress}/${a.target}`
	}
}

// 拉成就页全部数据：GET /users/me/achievements，组装 summary/recent/tabs/分组列表
export async function fetchAchievementPage() {
	const list = await get('/users/me/achievements')
	const unlocked = list.filter((a) => a.unlocked)
	const points = list.reduce((s, a) => s + (a.progress || 0), 0) * 10
	const recentSrc = unlocked
		.slice()
		.sort((a, b) => new Date(b.unlockedAt) - new Date(a.unlockedAt))[0]

	const summary = {
		badge: (recentSrc && recentSrc.badgeUrl) || achievementSummary.badge,
		score: String(points),
		total: String(unlocked.length)
	}
	const recent = recentSrc
		? {
			badge: recentSrc.badgeUrl,
			title: recentSrc.title,
			desc: recentSrc.description,
			date: (recentSrc.unlockedAt || '').slice(0, 10)
		}
		: recentAchievement

	const byTab = { all: list.map(toItem) }
	for (const t of TAB_DEFS) {
		if (t.key === 'all') continue
		byTab[t.key] = list.filter((a) => a.category === t.key).map(toItem)
	}
	return { summary, recent, tabs: TAB_DEFS, achievementsByTab: byTab }
}
