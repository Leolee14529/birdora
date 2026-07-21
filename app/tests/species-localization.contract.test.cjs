const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const test = require('node:test')
const assert = require('node:assert/strict')

const appRoot = join(__dirname, '..')
const read = (...parts) => readFileSync(join(appRoot, ...parts), 'utf8')

test('species copy has Chinese and English namespaces without an i18n dependency', () => {
	const source = read('common', 'localization.js')

	assert.match(source, /'zh-CN'/)
	assert.match(source, /'en-US'/)
	assert.match(source, /export function getSpeciesCopy/)
	assert.match(source, /export function setAppLocale/)
	assert.match(source, /Scientific name/)
})

test('species pages consume centralized copy instead of embedding interface text', () => {
	const list = read('subpackages', 'species', 'index.vue')
	const detail = read('subpackages', 'species', 'detail.vue')

	assert.match(list, /getSpeciesCopy\(\)/)
	assert.match(list, /copy\.list\.searchPlaceholder/)
	assert.match(list, /format\(copy\.list\.speciesCount/)
	assert.match(detail, /getSpeciesCopy\(\)/)
	assert.match(detail, /copy\.detail\.taxonomy/)
})

test('scientific names share one editorial serif italic token', () => {
	const tokens = read('styles', 'tokens.css')
	const home = read('components', 'home', 'BirdSpeciesScroll.vue')
	const list = read('subpackages', 'species', 'index.vue') + read('subpackages', 'species', 'index.css')
	const detail = read('subpackages', 'species', 'detail.vue')

	assert.match(tokens, /--bd-font-editorial-serif:/)
	for (const source of [home, list, detail]) {
		assert.match(source, /var\(--bd-font-editorial-serif/)
		assert.match(source, /font-style: italic/)
	}
	assert.match(detail, /taxonomy__value--latin/)
})

test('species files stay within the 300-line component limit', () => {
	for (const file of ['index.vue', 'index.css', 'detail.vue']) {
		const lines = read('subpackages', 'species', file).split(/\r?\n/).length
		assert.ok(lines <= 300, `${file} has ${lines} lines`)
	}
})
