const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const appRoot = join(__dirname, '..')
const read = (path) => readFileSync(join(appRoot, path), 'utf8')

const deviceRoutes = [
	'pages/device/index.vue',
	'subpackages/device/unpaired/index.vue',
	'subpackages/device/pairing/index.vue',
	'subpackages/device/connected/index.vue'
]

test('all registered device routes disclose that hardware support is unavailable', () => {
	for (const path of deviceRoutes) {
		const source = read(path)
		assert.match(source, /DeviceUnavailable/, `${path} must render the unavailable state`)
		assert.doesNotMatch(source, /setTimeout|redirectTo|navigateTo|showModal/, `${path} must not simulate a device lifecycle`)
	}

	const state = read('components/device/DeviceUnavailable.vue')
	assert.match(state, /设备能力暂未接入/)
	assert.match(state, /不会搜索、连接或读取 Birdora Glasses/)
	assert.match(state, /敬请期待/)
})

test('device routes contain no fabricated connected state or hardware readings', () => {
	const source = deviceRoutes.map(read).join('\n')
	assert.doesNotMatch(source, /模拟发现设备|设备已连接|正在搜索设备/)
	assert.doesNotMatch(source, /V2\.0\.5|32\.4 GB|64 GB|已是最新版本/)
})

test('migration map route does not load or hide demo route data', () => {
	const page = read('subpackages/map/overview.vue')
	const state = read('components/map/MapUnavailable.vue')

	assert.match(page, /MapUnavailable/)
	assert.doesNotMatch(page, /migrationMap|MigrationHeroMap|MigrationRouteList|MigrationStats|v-if="false"/)
	assert.match(state, /迁徙地图暂未接入/)
	assert.match(state, /不展示模拟路线、实时位置或虚构统计/)
	assert.match(state, /敬请期待/)
})
