const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const read = (relativePath) => fs.readFileSync(path.resolve(__dirname, '..', relativePath), 'utf8')

test('diary API adapter exposes page metadata and stable grouping', () => {
	const source = read('common/diary.js')
	assert.match(source, /export async function fetchDiaryPage\(tab = '全部', page = 1, size = 50\)/)
	assert.match(source, /const params = \{ page, size \}/)
	assert.match(source, /loadedCount: source\.length/)
	assert.match(source, /total: Number\(data\.total \|\| 0\)/)
	assert.match(source, /export function groupDiaryEntries/)
})

test('diary page loads subsequent pages without duplicate observations', () => {
	const page = read('pages/diary/index.vue')
	assert.match(page, /const targetPage = reset \? 1 : this\.page \+ 1/)
	assert.match(page, /fetchDiaryPage\(this\.activeTab, targetPage, this\.pageSize\)/)
	assert.match(page, /new Set\(this\.entries\.map\(\(entry\) => entry\.id\)\)/)
	assert.match(page, /this\.loadedCount \+= data\.loadedCount/)
	assert.match(page, /return this\.loadedCount < this\.total/)
	assert.match(page, /onReachBottom\(\)[\s\S]+this\.loadMore\(\)/)
	assert.match(page, /v-if="hasMore"[^>]+:disabled="loadingMore"/)
})
