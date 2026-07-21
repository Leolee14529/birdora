const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')
const read = (relativePath) => fs.readFileSync(path.join(appRoot, relativePath), 'utf8')

function loadPhotoUpload(uploadFile) {
	let source = read('common/diaryPhotoUpload.js')
	source = source.replace(/import \{ uploadFile \} from '.\/request\.js'/, 'const uploadFile = __uploadFile')
	source = source.replace(/\bexport\s+(?=(?:const|async\s+function)\b)/g, '')
	source += '\nmodule.exports = { MAX_DIARY_PHOTOS, uploadDiaryPhotos }\n'
	const module = { exports: {} }
	new Function('__uploadFile', 'module', 'exports', source)(uploadFile, module, module.exports)
	return module.exports
}

test('manual diary create is registered under the private diary subpackage', () => {
	const config = JSON.parse(read('pages.json'))
	const diary = config.subPackages.find((group) => group.root === 'subpackages/diary')
	assert.ok(diary.pages.some((page) => page.path === 'create'))
	assert.match(read('common/routes.js'), /DIARY_CREATE:\s*['"]\/subpackages\/diary\/create['"]/)
	assert.match(read('pages/diary/index.vue'), /ManualDiaryEntryCard/)
	assert.match(read('pages/diary/index.vue'), /ROUTES\.DIARY_CREATE/)
})

test('manual records use the real observation contract and only confirm a selected species', () => {
	const adapter = read('common/diary.js')
	const page = read('subpackages/diary/create.vue')
	assert.match(adapter, /post\('\/observations',\s*\{/)
	assert.match(adapter, /title:\s*input\.speciesName\.trim\(\)/)
	assert.match(adapter, /speciesId:\s*selectedSpeciesId/)
	assert.match(adapter, /status:\s*selectedSpeciesId \? 'confirmed' : 'pending'/)
	assert.match(adapter, /source:\s*'manual'/)
	assert.match(adapter, /mediaIds/)
	assert.match(page, /searchDiarySpecies/)
	assert.match(page, /createDiaryEntry\(\{ \.\.\.this\.form, observedAt: time, mediaIds \}\)/)
	assert.match(page, /观察时间不能晚于现在/)
	assert.match(page, /请填写记录标题/)
})

test('optional photos upload as drafts before the atomic observation create', () => {
	const upload = read('common/diaryPhotoUpload.js')
	const page = read('subpackages/diary/create.vue')
	assert.match(upload, /MAX_DIARY_PHOTOS = 9/)
	assert.match(upload, /uploadFile\('\/media\/upload', path, \{ purpose: 'diary-draft' \}\)/)
	assert.match(page, /uploadDiaryPhotos\(this\.photoPaths/)
	assert.match(page, /uploadDiaryPhotos[\s\S]+createDiaryEntry/)
	assert.match(page, /mediaIds/)
	assert.doesNotMatch(page, /文字日记已保存/)
})

test('photo draft upload preserves session guards and returns media ids', async () => {
	const events = []
	const calls = []
	const uploadFile = async (url, path, formData) => {
		events.push(`upload:${path}`)
		calls.push({ url, path, formData })
		return { id: path.endsWith('one.jpg') ? 11 : 12 }
	}
	const upload = loadPhotoUpload(uploadFile)
	const result = await upload.uploadDiaryPhotos(
		['wxfile://one.jpg', 'wxfile://two.jpg'],
		() => events.push('guard')
	)

	assert.deepEqual(events, ['guard', 'upload:wxfile://one.jpg', 'guard', 'guard', 'upload:wxfile://two.jpg', 'guard'])
	assert.deepEqual(result, [11, 12])
	assert.ok(calls.every((call) => call.url === '/media/upload' && call.formData.purpose === 'diary-draft'))
	await assert.rejects(() => upload.uploadDiaryPhotos(Array.from({ length: 10 }, (_, index) => `${index}.jpg`)), /最多添加 9 张/)
})

test('manual diary UI is explicitly private and contains no social publishing semantics', () => {
	const source = [
		'pages/diary/index.vue',
		'components/diary/ManualDiaryEntryCard.vue',
		'components/diary/DiaryCreateForm.vue',
		'subpackages/diary/create.vue'
	].map(read).join('\n')
	assert.match(source, /仅自己可见/)
	assert.match(source, /私人观鸟日记/)
	assert.match(source, /保存到私人日记/)
	assert.doesNotMatch(source, /社区|广场|发布|作者|点赞|评论|关注|粉丝|私信/)
	assert.doesNotMatch(read('components/home/HomeActionPanel.vue'), /发布观测/)
})

test('records without photos use a neutral owned placeholder', () => {
	assert.match(read('common/diary.js'), /diary-placeholder\.svg/)
	assert.ok(fs.existsSync(path.join(appRoot, 'static/birdora/diary-placeholder.svg')))
})

test('new manual diary files remain within the project line budget', () => {
	for (const file of [
		'components/diary/ManualDiaryEntryCard.vue',
		'components/diary/DiaryCreateForm.vue',
		'common/diaryPhotoUpload.js',
		'subpackages/diary/create.vue'
	]) {
		assert.ok(read(file).split(/\r?\n/).length <= 300, `${file} exceeds 300 lines`)
	}
})
