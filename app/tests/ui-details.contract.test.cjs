const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const test = require('node:test')
const assert = require('node:assert/strict')

const appRoot = join(__dirname, '..')
const read = (...parts) => readFileSync(join(appRoot, ...parts), 'utf8')

test('back navigation uses one accessible 88rpx control and local SVG icon', () => {
	const backButton = read('components', 'common', 'BackButton.vue')
	const navigationHeader = read('components', 'common', 'NavigationHeader.vue')
	const appHeader = read('components', 'common', 'AppHeader.vue')
	const detailNav = read('components', 'common', 'DetailNav.vue')

	assert.match(backButton, /width: 88rpx/)
	assert.match(backButton, /height: 88rpx/)
	assert.match(backButton, /caret-left-white\.svg/)
	assert.match(backButton, /aria-label="返回上一页"/)
	assert.match(navigationHeader, /<BackButton v-if="back"/)
	assert.match(appHeader, /<NavigationHeader/)
	assert.match(detailNav, /<NavigationHeader/)
})

test('custom Dock preserves four routes and the compact rectangular active state', () => {
	const dock = read('components', 'common', 'BottomNav.vue')

	assert.equal((dock.match(/<button/g) || []).length, 1, 'v-for must render one semantic button per item')
	assert.equal((dock.match(/key: '(?:home|recognition|diary|profile)'/g) || []).length, 4)
	assert.match(dock, /rgba\(255, 255, 252, 0\.98\)/)
	assert.match(dock, /height: calc\(76rpx \+ (?:constant|env)\(safe-area-inset-bottom\)\)/)
	assert.match(dock, /width: 128rpx/)
	assert.match(dock, /height: 64rpx/)
	assert.match(dock, /border-radius: 18rpx/)
	assert.doesNotMatch(dock, /height: 96rpx/)
})

test('dark inputs expose focus, inline error, and image-based password controls', () => {
	const source = read('components', 'auth', 'DarkInputField.vue')

	assert.match(source, /dark-input--focused/)
	assert.match(source, /dark-input--error/)
	assert.match(source, /aria-role="alert"/)
	assert.match(source, /eye-slash\.svg/)
	assert.match(source, /width: 88rpx/)
})

test('shared interaction states cover default, primary, secondary, and disabled buttons', () => {
	const source = read('App.vue')

	assert.match(source, /\.button-hover/)
	assert.match(source, /\.primary-button--pressed/)
	assert.match(source, /\.secondary-button--pressed/)
	assert.match(source, /button\[disabled\]/)
})

test('home bird cards render scientific names as editorial serif italics', () => {
	const source = read('components', 'home', 'BirdSpeciesScroll.vue')

	assert.match(source, /\.bird-card__latin\s*\{[^}]*font-family:[^;]*Georgia[^;]*serif/s)
	assert.match(source, /\.bird-card__latin\s*\{[^}]*font-style: italic/s)
	assert.match(source, /\.bird-card__latin\s*\{[^}]*font-weight: 400/s)
})
