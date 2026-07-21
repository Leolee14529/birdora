const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')

function read(relativePath) {
  return fs.readFileSync(path.join(appRoot, relativePath), 'utf8')
}

function registeredRoutes() {
  const config = JSON.parse(read('pages.json'))
  const main = config.pages.map((page) => page.path)
  const subpackages = (config.subPackages || []).flatMap((group) => (
    group.pages.map((page) => `${group.root}/${page.path}`)
  ))
  return [...main, ...subpackages]
}

test('registered routes expose private birding tools and no social surfaces', () => {
  const routes = registeredRoutes()

  assert.ok(routes.includes('pages/home/index'))
  assert.ok(routes.includes('pages/diary/index'))
  assert.ok(routes.includes('subpackages/recognition/index'))
  assert.ok(routes.includes('subpackages/species/index'))
  assert.ok(routes.includes('subpackages/species/detail'))
  assert.ok(routes.includes('subpackages/diary/detail'))

  const forbidden = routes.filter((route) => /recommend|messages|social|community|post/i.test(route))
  assert.deepEqual(forbidden, [])
})

test('primary navigation is Home, Recognition, Diary and Profile', () => {
  const navigation = read('components/common/BottomNav.vue')

  assert.match(navigation, /active === 'home'.+\u9996\u9875/s)
  assert.match(navigation, /active === 'recognition'.+\u8bc6\u9e1f/s)
  assert.match(navigation, /active === 'diary'.+\u65e5\u8bb0/s)
  assert.match(navigation, /active === 'profile'.+\u6211\u7684/s)
  assert.match(navigation, /subpackages\/recognition\/index/)
  assert.doesNotMatch(navigation, /messages|\u6d88\u606f|\u793e\u533a|recommend/)
})

test('recognition confirmation enters the private diary', () => {
	const recognitionPage = read('subpackages/recognition/index.vue')

	assert.match(recognitionPage, /pages\/diary\/index/)
	assert.match(recognitionPage, /getToken/)
	assert.match(recognitionPage, /recognition-login-card/)
	assert.doesNotMatch(recognitionPage, /subpackages\/social/)
})

test('runtime route and request code contains no public social API', () => {
  const runtimeFiles = [
    'pages.json',
    'components/common/BottomNav.vue',
    'components/home/HomeHeader.vue',
    'pages/home/index.vue',
    'pages/diary/index.vue',
    'subpackages/diary/detail.vue',
    'subpackages/recognition/index.vue',
    'subpackages/species/index.vue',
    'subpackages/species/detail.vue',
    'common/diary.js',
    'common/species.js'
  ]
  const source = runtimeFiles.map(read).join('\n')

  assert.doesNotMatch(source, /\/posts\b|\/community\b|\/social\b/)
  assert.doesNotMatch(source, /\u5173\u6ce8|\u7c89\u4e1d|\u70b9\u8d5e|\u8bc4\u8bba|\u79c1\u4fe1|\u793e\u533a/)
})
