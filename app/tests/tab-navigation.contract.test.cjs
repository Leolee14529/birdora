const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')
const read = (relativePath) => fs.readFileSync(path.join(appRoot, relativePath), 'utf8')
const primaryPages = [
	['pages/home/index.vue', 'home'],
	['pages/recognition/index.vue', 'recognition'],
	['pages/diary/index.vue', 'diary'],
	['pages/profile/index.vue', 'profile']
]

test('pages.json keeps four primary pages without a native tabBar override', () => {
	const config = JSON.parse(read('pages.json'))
	const registered = config.pages.map((page) => page.path)

	for (const [file] of primaryPages) assert.ok(registered.includes(file.replace(/\.vue$/, '')))
	assert.equal(config.tabBar, undefined)
	assert.match(read('common/routes.js'), /RECOGNITION:\s*['"]\/pages\/recognition\/index['"]/)
})

test('every primary page mounts the shared custom Dock', () => {
	for (const [file, active] of primaryPages) {
		const source = read(file)
		assert.match(source, new RegExp(`<BottomNav active="${active}"`))
		assert.match(source, /components\/common\/BottomNav\.vue/)
	}

	const dock = read('components/common/BottomNav.vue')
	assert.equal((dock.match(/key: '(?:home|recognition|diary|profile)'/g) || []).length, 4)
	assert.match(dock, /width: 128rpx/)
	assert.match(dock, /height: 64rpx/)
	assert.match(dock, /border-radius: 18rpx/)
})

test('the old recognition deep link remains a small compatibility shell', () => {
	const config = JSON.parse(read('pages.json'))
	const legacyPackage = config.subPackages.find((item) => item.root === 'subpackages/recognition')
	const shell = read('subpackages/recognition/index.vue')

	assert.ok(legacyPackage)
	assert.ok(legacyPackage.pages.some((page) => page.path === 'index'))
	assert.match(shell, /switchPrimary\(ROUTES\.RECOGNITION\)/)
	assert.match(shell, /uni\.reLaunch\(\{ url: ROUTES\.RECOGNITION \}\)/)
	assert.doesNotMatch(shell, /common\/recognition\.js|RecognitionPhotoPanel|RecognitionResultPanel/)
	assert.ok(shell.split(/\r?\n/).length <= 60)
})

test('primary navigation uses one redirect helper and never accumulates page stacks', () => {
	const routes = read('common/routes.js')
	const dock = read('components/common/BottomNav.vue')

	assert.match(routes, /export function switchPrimary[\s\S]+uni\.redirectTo/)
	assert.match(routes, /export function navigate[\s\S]+isPrimaryRoute\(url\)[\s\S]+switchPrimary\(url\)/)
	assert.match(routes, /export function redirect[\s\S]+isPrimaryRoute\(url\)[\s\S]+switchPrimary\(url\)/)
	assert.match(dock, /redirect\(item\.url\)/)
	assert.doesNotMatch(dock, /uni\.navigateTo|uni\.switchTab/)
})

test('known cross-surface entries use the primary-route helper', () => {
	const expectations = [
		['pages/home/index.vue', /switchPrimary\(ROUTES\.RECOGNITION\)[\s\S]+switchPrimary\(ROUTES\.DIARY\)/],
		['pages/diary/index.vue', /switchPrimary\(ROUTES\.RECOGNITION\)/],
		['pages/profile/index.vue', /switchPrimary\(item\.url\)/],
		['pages/recognition/index.vue', /switchPrimary\(ROUTES\.DIARY\)/],
		['subpackages/species/detail.vue', /switchPrimary\(ROUTES\.RECOGNITION\)/],
		['subpackages/diary/detail.vue', /switchPrimary\(ROUTES\.DIARY\)/],
		['common/routes.js', /backOrRedirect[\s\S]+isPrimaryRoute\(fallbackUrl\)[\s\S]+switchPrimary\(fallbackUrl\)/]
	]
	for (const [relativePath, pattern] of expectations) assert.match(read(relativePath), pattern)
})

test('developer-tools smoke targets the current routes and custom Dock boundary', () => {
	const smoke = read('tests/wechat-devtools-smoke.cjs')
	assert.match(smoke, /path: '\/pages\/recognition\/index'/)
	assert.match(smoke, /miniProgram\.reLaunch\(route\.path\)/)
	assert.match(smoke, /\.bottom-nav/)
	assert.doesNotMatch(smoke, /miniProgram\.switchTab/)
})
