const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')
const read = (relativePath) => fs.readFileSync(path.join(appRoot, relativePath), 'utf8')

test('review data comes from the authenticated API without demo task fallbacks', () => {
	const source = read('common/reviewAssets.js')

	assert.match(source, /import \{ get, put, toApiUrl \}/)
	assert.match(source, /mediaUrl \? toApiUrl\(mediaUrl\) : DEFAULT_IMAGE/)
	assert.match(source, /requirePositiveId\(task && task\.id, '复盘任务'\)/)
	assert.match(source, /requirePositiveId\(id\)/)
	assert.doesNotMatch(source, /DEFAULT_TASKS|birdora_review_tasks|getLocalReviewTasks/)
	assert.doesNotMatch(source, /补充 3 条未命名鸟种|同步眼镜端 2 段音频|归档本周精选照片/)
})

test('review list exposes honest loading, error and empty states', () => {
	const page = read('subpackages/assets/review/index.vue')
	const stats = read('components/assets/ReviewStats.vue')

	assert.match(page, /v-if="!loggedIn"/)
	assert.match(page, /复盘数据加载失败/)
	assert.match(page, /暂无复盘记录/)
	assert.match(page, /this\.tasks = \[\][\s\S]+this\.records = \[\][\s\S]+this\.errorText = error\.message/)
	assert.doesNotMatch(page, /trend:\s*['"](?:\+3|-2|\+1)['"]/)
	assert.match(stats, /v-if="item\.trend"/)
})

test('review detail rejects invalid ids and never displays fabricated species or media counts', () => {
	const page = read('subpackages/assets/review/detail.vue')

	assert.match(page, /const id = Number\(query\.id\)/)
	assert.match(page, /!Number\.isInteger\(id\) \|\| id <= 0/)
	assert.match(page, /v-if="loading"/)
	assert.match(page, /v-else-if="errorText"/)
	assert.match(page, /:disabled="saving \|\| status === '已归档'"/)
	assert.match(page, /record\.species \|\| '待确认'/)
	assert.doesNotMatch(page, /query\.id \|\| 1|普通翠鸟|照片 4 张，音频 1 段/)
})
