const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')
const read = (relativePath) => fs.readFileSync(path.join(appRoot, relativePath), 'utf8')

test('diary keeps one clear private writing entry above the record feed', () => {
	const page = read('pages/diary/index.vue')
	const entry = read('components/diary/ManualDiaryEntryCard.vue')

	assert.equal((page.match(/<ManualDiaryEntryCard/g) || []).length, 1)
	assert.ok(page.indexOf('<ManualDiaryEntryCard') < page.indexOf('<DiaryGroup'))
	assert.match(entry, />写日记</)
	assert.match(entry, />仅自己可见</)
	assert.match(entry, />从照片识鸟</)
	assert.match(entry, /@click="\$emit\('create'\)"/)
	assert.match(entry, /@click="\$emit\('recognize'\)"/)
	assert.match(page, /点击上方“写日记”，或识别一只鸟并确认结果/)
})

test('diary writing actions use owned icons and accessible mobile targets', () => {
	const entry = read('components/diary/ManualDiaryEntryCard.vue')

	assert.match(entry, /\/static\/birdora\/diary-placeholder\.svg/)
	assert.match(entry, /\/static\/birdora\/icons\/binoculars\.svg/)
	assert.match(entry, /\/static\/birdora\/icons\/lock-key\.svg/)
	assert.match(entry, /\.manual-entry__primary,[\s\S]+\.manual-entry__secondary[\s\S]+min-height:\s*88rpx/)
	assert.match(entry, /aria-label="写日记，内容仅自己可见"/)
	assert.match(entry, /aria-label="从照片识鸟"/)
	assert.ok(entry.split(/\r?\n/).length <= 300, 'ManualDiaryEntryCard must remain within the component size budget')
})

test('top diary entry remains a private tool without social semantics', () => {
	const entry = read('components/diary/ManualDiaryEntryCard.vue')
	for (const forbidden of ['作者', '关注', '点赞', '评论', '分享', '公开', '社区', '广场']) {
		assert.doesNotMatch(entry, new RegExp(forbidden))
	}
})
