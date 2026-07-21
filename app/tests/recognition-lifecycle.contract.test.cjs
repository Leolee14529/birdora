const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const page = fs.readFileSync(path.resolve(__dirname, '../pages/recognition/index.vue'), 'utf8')
const state = fs.readFileSync(path.resolve(__dirname, '../pages/recognition/recognitionState.js'), 'utf8')

test('recognition checks the public capability flag before opening camera or album', () => {
	assert.match(page, /getCapabilities/)
	assert.match(page, /capabilities\.aiRecognition === true/)
	assert.match(page, /async chooseImage\(sourceType\)[\s\S]+await this\.checkCapability\(\)/)
	assert.match(page, /识别服务正在维护/)
	assert.match(page, /@camera="chooseImage\('camera'\)"/)
	assert.match(page, /@album="chooseImage\('album'\)"/)
})

test('recognition pauses polling while hidden and safely resumes an active task', () => {
	assert.match(page, /onHide\(\)[\s\S]+this\.resetPolling\(\)/)
	assert.match(page, /this\.taskId && \['queued', 'processing'\]\.includes\(this\.state\)/)
	assert.match(page, /const version = this\.resetPolling\(\)[\s\S]+this\.poll\(version\)/)
	assert.match(page, /onUnload\(\)[\s\S]+this\.resetPolling\(\)/)
})

test('cached recognition tab clears private and transitional state safely', () => {
	for (const field of ['state', 'imagePath', 'media', 'taskId', 'candidates', 'selectedSpeciesId', 'keyword', 'searchResults']) {
		assert.match(state, new RegExp(`target\\.${field}\\s*=`), `${field} must reset between sessions`)
	}

	assert.match(page, /if \(!sessionToken\)[\s\S]+resetRecognitionSession\(this\)/)
	assert.match(page, /this\._sessionToken && this\._sessionToken !== sessionToken[\s\S]+resetRecognitionSession\(this\)/)
	assert.match(page, /onHide\(\)[\s\S]+?this\.clearTransitionTimer\(\)[\s\S]+?resetRecognitionSession\(this\)[\s\S]+?onUnload\(\)/)
	assert.match(page, /resetRecognitionSession\(this\)[\s\S]+switchPrimary\(ROUTES\.DIARY\)/)
})
