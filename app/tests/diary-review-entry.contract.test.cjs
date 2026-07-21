const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')

function read(relativePath) {
	return fs.readFileSync(path.join(appRoot, relativePath), 'utf8')
}

test('the diary owns the review entry while the entry component stays presentational', () => {
	const diary = read('pages/diary/index.vue')
	const entry = read('components/diary/ReviewEntryCard.vue')
	const profile = read('pages/profile/index.vue')

	assert.match(diary, /<ReviewEntryCard @select="openReview"/)
	assert.match(diary, /openReview\(\)\s*{\s*uni\.navigateTo\(\{ url: '\/subpackages\/assets\/review\/index' \}\)/)
	assert.doesNotMatch(diary, /reviewAssets\.js|\/review-tasks/)
	assert.match(entry, /name: 'ReviewEntryCard'/)
	assert.match(entry, /emits: \['select'\]/)
	assert.match(entry, /aria-role="button"/)
	assert.match(entry, /aria-label="打开复盘管理"/)
	assert.match(entry, /hover-class="review-entry--pressed"/)
	assert.match(entry, /clipboard-text\.svg/)
	assert.doesNotMatch(entry, /uni\.(?:navigateTo|redirectTo|reLaunch)/)
	assert.doesNotMatch(entry, /reviewAssets\.js|\/observations|\/review-tasks/)
	assert.doesNotMatch(profile, /复盘管理|\/subpackages\/assets\/review\/index/)
})

test('the migrated page and component remain below the 300-line limit', () => {
	for (const relativePath of ['pages/diary/index.vue', 'pages/profile/index.vue', 'components/diary/ReviewEntryCard.vue']) {
		assert.ok(read(relativePath).split(/\r?\n/).length <= 300, `${relativePath} exceeds 300 lines`)
	}
})
