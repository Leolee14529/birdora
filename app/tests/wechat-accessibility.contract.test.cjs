const assert = require('node:assert/strict')
const { readdirSync, readFileSync } = require('node:fs')
const { join, relative } = require('node:path')
const test = require('node:test')

const appRoot = join(__dirname, '..')
const read = (...parts) => readFileSync(join(appRoot, ...parts), 'utf8')

function collectVueFiles(directory) {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		if (entry.name === 'unpackage') return []
		const fullPath = join(directory, entry.name)
		return entry.isDirectory() ? collectVueFiles(fullPath) : entry.name.endsWith('.vue') ? [fullPath] : []
	})
}

function openingTags(source, tagName) {
	return source.match(new RegExp(`<${tagName}\\b[^>]*>`, 'gs')) || []
}

test('view, text, and image semantics use WeChat aria-role instead of web role', () => {
	for (const file of collectVueFiles(appRoot)) {
		const source = readFileSync(file, 'utf8')
		for (const tagName of ['view', 'text', 'image']) {
			for (const tag of openingTags(source, tagName)) {
				assert.doesNotMatch(
					tag,
					/\s:?role\s*=/,
					`${relative(appRoot, file)} must use aria-role on <${tagName}>`
				)
			}
		}
	}
})

test('interactive controls and announcements expose the intended WeChat semantics', () => {
	const calendar = read('components', 'auth', 'BirthCalendar.vue')
	const agreement = read('components', 'common', 'AgreementRow.vue')
	const darkInput = read('components', 'auth', 'DarkInputField.vue')
	const asyncState = read('components', 'common', 'AsyncStatePanel.vue')
	const formError = read('components', 'common', 'FormErrorText.vue')
	const navigation = read('components', 'common', 'NavigationHeader.vue')
	const speciesImage = read('components', 'common', 'SpeciesImage.vue')
	const recognition = read('pages', 'recognition', 'components', 'RecognitionPhotoPanel.vue')

	assert.equal((calendar.match(/aria-role="button"/g) || []).length, 2)
	assert.match(agreement, /aria-role="checkbox"/)
	assert.match(agreement, /:aria-checked="String\(checked\)"/)
	assert.match(darkInput, /aria-role="button"/)
	assert.match(darkInput, /aria-role="alert"/)
	assert.match(asyncState, /:aria-role="state === 'error' \? 'alert' : 'status'"/)
	assert.match(formError, /aria-role="alert"/)
	assert.match(navigation, /aria-role="button"/)
	assert.match(speciesImage, /aria-role="img"/)
	assert.match(recognition, /aria-role="status"/)
	assert.match(recognition, /aria-role="alert"/)
})

test('native button and input controls keep their native roles', () => {
	for (const file of collectVueFiles(appRoot)) {
		const source = readFileSync(file, 'utf8')
		for (const tagName of ['button', 'input']) {
			for (const tag of openingTags(source, tagName)) {
				assert.doesNotMatch(
					tag,
					/\s(?:\:?role|\:?aria-role)\s*=/,
					`${relative(appRoot, file)} must preserve native <${tagName}> semantics`
				)
			}
		}
	}
})
