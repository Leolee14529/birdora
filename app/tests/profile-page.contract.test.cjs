const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')

function read(relativePath) {
	return fs.readFileSync(path.join(appRoot, relativePath), 'utf8')
}

test('profile page keeps four personal routes and delegates review work to the diary', () => {
	const page = read('pages/profile/index.vue')
	const expectedEntries = [
		['观鸟成就', '/subpackages/profile/achievement/index'],
		['观鸟日记', '/pages/diary/index'],
		['个人信息', '/subpackages/profile/info/index'],
		['账号与安全', '/subpackages/profile/settings/index']
	]

	for (const [label, route] of expectedEntries) {
		assert.match(page, new RegExp(`${label}[^\n]+${route.replaceAll('/', '\\/')}`))
	}
	assert.match(page, /<BottomNav active="profile"/)
	assert.match(page, /<AppHeader title="我的" :back="false"/)
	assert.doesNotMatch(page, /复盘管理|\/subpackages\/assets\/review\/index/)
	assert.doesNotMatch(page, /社区|关注|粉丝|点赞|评论|私信|公开发布/)
})

test('profile visual system uses grouped editorial hierarchy and one icon family', () => {
	const page = read('pages/profile/index.vue')
	const menu = read('components/profile/ProfileMenu.vue')
	const summary = read('components/profile/ProfileSummaryCard.vue')
	const source = `${page}\n${menu}\n${summary}`

	assert.match(page, /FIELD NOTES/)
	assert.match(page, /ACCOUNT/)
	assert.match(page, /观鸟档案/)
	assert.match(page, /calc\(var\(--status-bar-height\) \+ 20rpx\)/)
	assert.doesNotMatch(page, /padding-top:\s*208rpx/)
	assert.doesNotMatch(source, /profile-(?:person|achievement|records|review|settings)\.png|ui-arrow\.png/)
	assert.doesNotMatch(summary, /🐦|avatar-emoji/)
	assert.match(summary, /profile-avatar\.webp/)
	assert.match(summary, /<PrivateMediaImage[\s\S]+:src="safeUser\.avatarUrl"/)
	assert.match(summary, /MY BIRDORA/)
	assert.match(summary, /仅自己可见/)
	assert.match(summary, /\.profile-card__body\s*\{[^}]*min-width:\s*0/s)
	assert.match(summary, /\.profile-card__name\s*\{[^}]*text-overflow:\s*ellipsis[^}]*white-space:\s*nowrap/s)
	assert.match(summary, /\.profile-card__id\s*\{[^}]*text-overflow:\s*ellipsis[^}]*white-space:\s*nowrap/s)
	assert.match(menu, /aria-role="button"/)
	assert.match(menu, /:aria-label="'打开' \+ item\.label"/)

	for (const icon of ['medal', 'notebook', 'user-circle', 'shield-check', 'caret-right']) {
		assert.match(source, new RegExp(`/static/birdora/profile/${icon}\\.svg`))
	}
})

test('profile redirects through the shared primary-route helper for diary', () => {
	const page = read('pages/profile/index.vue')

	assert.match(page, /item\.url === ROUTES\.DIARY[\s\S]+switchPrimary\(item\.url\)/)
})

test('profile refresh keeps pending changes ahead of the remote profile fetch', () => {
	const page = read('pages/profile/index.vue')
	const syncIndex = page.indexOf('await syncAllProfileChanges()')
	const fetchIndex = page.indexOf('await fetchProfile()')

	assert.ok(syncIndex >= 0)
	assert.ok(fetchIndex > syncIndex)
})
