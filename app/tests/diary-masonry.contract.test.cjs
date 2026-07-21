const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')
const read = (relativePath) => fs.readFileSync(path.join(appRoot, relativePath), 'utf8')

test('private diary renders a compact two-column image-first masonry', () => {
	const source = read('components/diary/DiaryGroup.vue')

	assert.match(source, /class="diary-masonry"/)
	assert.match(source, /grid-template-columns:\s*minmax\(0, 1fr\) minmax\(0, 1fr\)/)
	assert.match(source, /v-for="\(column, columnIndex\) in columns"/)
	assert.match(source, /diary-card__media--tall/)
	assert.match(source, /heights\[0\] <= heights\[1\]/)
	assert.match(source, /@media screen and \(max-width: 360px\)/)
	assert.ok(source.split(/\r?\n/).length <= 300, 'DiaryGroup must remain within the component size budget')
})

test('masonry cards remain private field notes rather than social posts', () => {
	const source = read('components/diary/DiaryGroup.vue')

	assert.match(source, /<PrivateMediaImage[\s\S]+:src="item\.record\.image"/)
	assert.match(source, /item\.record\.name/)
	assert.match(source, /item\.record\.confirmed/)
	assert.match(source, /item\.record\.time/)
	assert.match(source, /item\.record\.location/)
	assert.match(source, /v-if="item\.note"/)
	assert.match(source, /diary-placeholder\.svg/)
	assert.match(source, /无照片 · 文字记录/)

	for (const forbidden of ['作者', '头像', '点赞', '评论', '关注', '分享', '公开', '社区']) {
		assert.doesNotMatch(source, new RegExp(forbidden))
	}
})
