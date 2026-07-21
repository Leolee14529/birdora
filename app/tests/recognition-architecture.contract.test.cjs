const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')
const featureRoot = path.join(appRoot, 'pages', 'recognition')

function read(relativePath) {
	return fs.readFileSync(path.join(appRoot, relativePath), 'utf8')
}

function lineCount(relativePath) {
	return read(relativePath).split(/\r?\n/).length
}

const files = {
	page: 'pages/recognition/index.vue',
	login: 'pages/recognition/components/RecognitionLoginCard.vue',
	photo: 'pages/recognition/components/RecognitionPhotoPanel.vue',
	result: 'pages/recognition/components/RecognitionResultPanel.vue',
	media: 'pages/recognition/recognitionMedia.js',
	state: 'pages/recognition/recognitionState.js'
}

test('recognition UI and helpers stay main-package feature-local and below 300 lines', () => {
	for (const relativePath of Object.values(files)) {
		assert.ok(fs.existsSync(path.join(appRoot, relativePath)), `${relativePath} should exist`)
		assert.ok(lineCount(relativePath) <= 300, `${relativePath} should stay within 300 lines`)
	}

	const page = read(files.page)
	assert.match(page, /from '\.\/components\/RecognitionLoginCard\.vue'/)
	assert.match(page, /from '\.\/components\/RecognitionPhotoPanel\.vue'/)
	assert.match(page, /from '\.\/components\/RecognitionResultPanel\.vue'/)
	assert.match(page, /from '\.\/recognitionMedia\.js'/)
	assert.match(page, /from '\.\/recognitionState\.js'/)
	assert.doesNotMatch(page, /@\/components\/recognition|@\/common\/recognitionMedia/)
	assert.ok(fs.statSync(featureRoot).isDirectory())
})

test('page owns recognition effects while child components stay presentational', () => {
	const page = read(files.page)
	const media = read(files.media)
	const childSource = [files.login, files.photo, files.result].map(read).join('\n')

	assert.match(page, /from '@\/common\/recognition\.js'/)
	assert.match(page, /getToken/)
	assert.match(page, /chooseRecognitionImage\(sourceType\)/)
	assert.match(media, /callUni\('chooseImage'/)
	assert.match(page, /getRecognition/)
	assert.match(page, /setTimeout\(\(\) => this\.poll\(version\), 1500\)/)
	assert.match(page, /confirmRecognition/)
	assert.match(page, /switchPrimary\(ROUTES\.DIARY\)/)
	assert.doesNotMatch(childSource, /common\/recognition|uni\.(?:navigate|redirect|request|uploadFile)|setTimeout|setInterval/)
})

test('split components preserve the original recognition states and copy', () => {
	const page = read(files.page)
	const login = read(files.login)
	const photo = read(files.photo)
	const result = read(files.result)

	assert.match(page, /v-if="loggedIn && resultVisible"/)
	assert.match(page, /state === 'succeeded' \|\| this\.state === 'confirming'/)
	assert.match(login, /登录后开始识鸟/)
	assert.match(login, /recognition-login-card/)
	assert.match(login, /\$emit\('login'\)/)
	assert.match(photo, /让鸟成为画面主角/)
	assert.match(photo, /拍照识别/)
	assert.match(photo, /从相册选择/)
	assert.match(photo, /AI 识别暂不可用/)
	assert.match(photo, /steps: \['上传', '排队', '识别', '保存'\]/)
	assert.match(photo, /使用当前图片重试/)
	assert.match(photo, /照片仅用于鸟种识别/)
	assert.match(result, /识别完成，请确认鸟种/)
	assert.match(result, /AI 推荐/)
	assert.match(result, /都不是？手动搜索鸟种/)
	assert.match(result, /确认并写入日记/)
	assert.match(result, /\$emit\('keyword-change'/)
	assert.match(result, /<button v-for="\(item, index\) in candidates"/)
	assert.match(result, /<button class="manual-row/)
	assert.match(result, /<button v-for="bird in searchResults"/)
	assert.match(result, /aria-pressed/)
})

test('image and polling safeguards remain intact', () => {
	const page = read(files.page)
	const media = read(files.media)

	assert.match(media, /10 \* 1024 \* 1024/)
	assert.match(media, /MAX_IMAGE_EDGE = 1600/)
	assert.match(media, /quality: 80/)
	assert.match(media, /sourceType === 'camera'/)
	assert.match(media, /cancel/i)
	assert.match(page, /Date\.now\(\) \+ 45000/g)
	assert.match(page, /pollVersion/)
	assert.match(page, /searchVersion/)
	assert.match(page, /this\.keyword\.trim\(\)/)
	assert.match(page, /rank: 0, speciesId: bird\.id[\s\S]+manual: true/)
	assert.match(page, /selectedSpeciesId = candidates\[0\]\.speciesId/)
	assert.match(page, /resetRecognitionSession\(this\)[\s\S]+switchPrimary\(ROUTES\.DIARY\)/)
})
