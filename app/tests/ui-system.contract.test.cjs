const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const test = require('node:test')

const appRoot = join(__dirname, '..')
const read = (...parts) => readFileSync(join(appRoot, ...parts), 'utf8')
const lines = (...parts) => read(...parts).split(/\r?\n/).length

test('shared design tokens are imported without adding runtime dependencies', () => {
	const app = read('App.vue')
	const tokens = read('styles', 'tokens.css')
	const packageJson = JSON.parse(read('package.json'))

	assert.match(app, /@import "\.\/styles\/tokens\.css"/)
	assert.match(tokens, /--bd-brand-700:/)
	assert.match(tokens, /--bd-radius-pill:/)
	assert.match(tokens, /--bd-motion-fast:/)
	assert.deepEqual(packageJson.dependencies, {})
})

test('species views reuse accessible async and reliable image components', () => {
	const list = read('subpackages', 'species', 'index.vue')
	const detail = read('subpackages', 'species', 'detail.vue')
	const image = read('components', 'common', 'SpeciesImage.vue')
	const asyncState = read('components', 'common', 'AsyncStatePanel.vue')
	const speciesData = read('common', 'species.js')

	assert.match(list, /<AsyncStatePanel/)
	assert.match(detail, /<AsyncStatePanel/)
	assert.match(list, /<SpeciesImage/)
	assert.match(image, /lazy-load/)
	assert.match(image, /@error="handleError"/)
	assert.match(image, /handleError\(\)[\s\S]*this\.failed = true/)
	assert.match(asyncState, /aria-live/)
	assert.match(speciesData, /VERIFIED_SPECIES_IMAGES/)
	assert.doesNotMatch(speciesData, /\/翠鸟\//)
})

test('home has one recognition entry and cached header measurements', () => {
	const home = read('pages', 'home', 'index.vue')
	const header = read('components', 'home', 'HomeHeader.vue')
	const layout = read('common', 'layout.js')

	assert.doesNotMatch(home, /AiIdentifyCard/)
	assert.match(home, /<HomeHeroCard @select="openRecognition"/)
	assert.match(header, /getHeaderInsets/)
	assert.doesNotMatch(header, /getSystemInfoSync/)
	assert.match(layout, /cachedHeaderInsets/)
})

test('home spacing follows one relationship-based vertical rhythm', () => {
	const home = read('pages', 'home', 'index.vue')
	const hero = read('components', 'home', 'HomeHeroCard.vue')
	const birds = read('components', 'home', 'BirdSpeciesScroll.vue')

	assert.match(hero, /margin-top: var\(--bd-space-4, 32rpx\)/)
	assert.match(home, /margin-top: var\(--bd-space-2, 16rpx\)/)
	assert.match(home, /<view class="section-row" aria-hidden="true"><\/view>/)
	assert.match(home, /\.section-row\s*\{[^}]*min-height: var\(--bd-space-3, 24rpx\)[^}]*margin: var\(--bd-space-3, 24rpx\) 0 var\(--bd-space-2, 16rpx\)/s)
	assert.match(birds, /padding: var\(--bd-space-1, 8rpx\) 6rpx 28rpx/)
})

test('home keeps the quiet bird-guide spacer without redundant labels', () => {
	const home = read('pages', 'home', 'index.vue')

	assert.match(home, /<view class="section-row" aria-hidden="true"><\/view>/)
	assert.doesNotMatch(home, /BIRD GUIDE/)
	assert.doesNotMatch(home, /<text class="section-heading">鸟类百科<\/text>/)
	assert.doesNotMatch(home, /<text class="section-link"[^>]*>查看全部<\/text>/)
})

test('home hero uses one semantic thumb-friendly action in the lower right', () => {
	const hero = read('components', 'home', 'HomeHeroCard.vue')

	assert.match(hero, /<button class="hero-card__action glass-pill"/)
	assert.match(hero, /\.hero-card__action\s*\{[^}]*right: 30rpx[^}]*bottom: 28rpx/s)
	assert.match(hero, /\.hero-card__action\s*\{[^}]*height: 88rpx/s)
	assert.doesNotMatch(hero, /<view class="hero-card glass-float"[^>]*@click/)
})

test('recognition orchestration stays below 300 lines and rejects stale polling', () => {
	const page = read('pages', 'recognition', 'index.vue')
	const media = read('pages', 'recognition', 'recognitionMedia.js')
	const resultPanel = read('pages', 'recognition', 'components', 'RecognitionResultPanel.vue')

	assert.ok(lines('pages', 'recognition', 'index.vue') <= 300)
	assert.match(page, /from '\.\/components\/RecognitionPhotoPanel\.vue'/)
	assert.match(page, /from '\.\/components\/RecognitionResultPanel\.vue'/)
	assert.match(page, /from '\.\/recognitionMedia\.js'/)
	assert.match(page, /pollVersion/)
	assert.match(page, /isCurrent\(version\)/)
	assert.match(media, /MAX_IMAGE_BYTES/)
	assert.match(media, /buildCompressionOptions/)
	assert.match(resultPanel, /<button v-for="\(item, index\) in candidates"/)
})

test('navigation uses button semantics and preserves safe auth return routes', () => {
	const back = read('components', 'common', 'BackButton.vue')
	const bottom = read('components', 'common', 'BottomNav.vue')
	const routes = read('common', 'routes.js')
	const welcome = read('pages', 'auth', 'welcome.vue')
	const login = read('subpackages', 'auth', 'login', 'index.vue')

	assert.match(back, /<button/)
	assert.match(bottom, /<button/)
	assert.match(bottom, /v-for="item in items"/)
	assert.match(routes, /export function switchPrimary/)
	assert.match(routes, /uni\.redirectTo/)
	assert.match(routes, /safeInternalRoute/)
	assert.match(welcome, /redirect: this\.redirect/)
	assert.match(login, /relaunch\(this\.redirect\)/)
})
