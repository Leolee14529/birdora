const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const source = fs.readFileSync(path.resolve(__dirname, '../subpackages/species/index.vue'), 'utf8')

test('species directory can load every server page without duplicates', () => {
	assert.match(source, /pageSize: 50/)
	assert.match(source, /const targetPage = reset \? 1 : this\.page \+ 1/)
	assert.match(source, /const keyword = this\.keywordApplied/)
	assert.match(source, /fetchSpeciesList\(keyword, targetPage, this\.pageSize\)/)
	assert.match(source, /requestId !== this\.requestId \|\| keyword !== this\.keywordApplied/)
	assert.match(source, /const known = new Set\(this\.items\.map\(\(item\) => item\.id\)\)/)
	assert.match(source, /data\.items\.filter\(\(item\) => !known\.has\(item\.id\)\)/)
	assert.match(source, /return this\.items\.length < this\.total/)
	assert.match(source, /onReachBottom\(\)[\s\S]+this\.loadMore\(\)/)
})

test('new searches reset pagination while load-more errors keep existing results', () => {
	assert.match(source, /search\(\)[\s\S]+this\.load\(true\)/)
	assert.match(source, /clearSearch\(\)[\s\S]+this\.load\(true\)/)
	assert.match(source, /if \(reset\) this\.errorText = error\.message[\s\S]+else uni\.showToast/)
	assert.match(source, /v-if="hasMore"[^>]+:disabled="loadingMore"/)
})
