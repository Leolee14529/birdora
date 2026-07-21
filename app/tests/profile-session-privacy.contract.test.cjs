const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const test = require('node:test')

const appRoot = join(__dirname, '..')
const read = (...parts) => readFileSync(join(appRoot, ...parts), 'utf8')

const PRIVATE_KEYS = [
	'birdora_token',
	'birdora_user',
	'birdora_profile_pending_patch',
	'birdora_profile_pending_avatar',
	'birdora_review_tasks'
]

function stripExports(source) {
	return source.replace(/\bexport\s+(?=(?:const|function|async\s+function)\b)/g, '')
}

function storageUni(seed = {}, overrides = {}) {
	const storage = new Map(Object.entries(seed))
	const removedFiles = []
	const uni = {
		getStorageSync(key) { return storage.get(key) },
		setStorageSync(key, value) { storage.set(key, value) },
		removeStorageSync(key) { storage.delete(key) },
		removeSavedFile({ filePath, success }) {
			removedFiles.push(filePath)
			if (success) success()
		},
		...overrides
	}
	return { uni, storage, removedFiles }
}

function loadRequest(uni) {
	let source = read('common', 'request.js')
	source = source.replace(
		/import \{ API_BASE_URL, API_ENVIRONMENT, API_ENVIRONMENTS \} from '@\/common\/runtimeConfig\.js'/,
		"const API_BASE_URL = 'https://api.example.test/api'; const API_ENVIRONMENT = {}; const API_ENVIRONMENTS = {}"
	)
	source = stripExports(source)
	source += '\nmodule.exports = { getToken, setToken, clearToken, request, uploadFile }\n'
	const module = { exports: {} }
	new Function('uni', 'module', 'exports', source)(uni, module, module.exports)
	return module.exports
}

function loadUser(uni, deps) {
	let source = read('common', 'user.js')
	source = source.replace(
		/import \{ get, put, getToken, toApiUrl \} from '@\/common\/request\.js'/,
		'const { get, put, getToken, toApiUrl } = __deps'
	)
	source = source.replace(
		/import \{ uploadProfileAvatar \} from '@\/common\/profileAvatarUpload\.js'/,
		'const { uploadProfileAvatar } = __deps'
	)
	source = stripExports(source)
	source += '\nmodule.exports = { getCachedUser, setCachedUser, getPendingProfilePatch, saveProfilePatch, persistAvatarFile }\n'
	const module = { exports: {} }
	new Function('uni', '__deps', 'module', 'exports', source)(uni, deps, module, module.exports)
	return module.exports
}

function loadProfileInfo() {
	let source = read('common', 'profileInfo.js')
	source = source.replace(
		/import \{ fetchProfile, fetchStats \} from ['"]\.\/user\.js['"]/,
		'const fetchProfile = async () => ({}); const fetchStats = async () => ({})'
	)
	source = stripExports(source)
	source += '\nmodule.exports = { profile, profileRows, profileStats, buildProfileInfo }\n'
	const module = { exports: {} }
	new Function('module', 'exports', source)(module, module.exports)
	return module.exports
}

function seedPrivateStorage() {
	return {
		birdora_token: 'old-token',
		birdora_user: { id: 'old-user', nickname: '上一位用户' },
		birdora_profile_pending_patch: { nickname: '待同步旧昵称' },
		birdora_profile_pending_avatar: { path: 'wxfile://old-avatar.jpg' },
		birdora_review_tasks: [{ id: 'old-task', title: '上一位用户的复盘' }]
	}
}

function assertPrivateStorageCleared(storage, { token } = {}) {
	for (const key of PRIVATE_KEYS) {
		if (key === 'birdora_token' && token !== undefined) {
			assert.equal(storage.get(key), token)
		} else {
			assert.equal(storage.has(key), false, `${key} should be removed`)
		}
	}
}

test('session replacement and both 401 transports synchronously clear every private cache', async () => {
	{
		const harness = storageUni(seedPrivateStorage())
		const api = loadRequest(harness.uni)
		api.setToken('new-token')
		assertPrivateStorageCleared(harness.storage, { token: 'new-token' })
		assert.deepEqual(harness.removedFiles, ['wxfile://old-avatar.jpg'])
	}

	for (const transport of ['request', 'uploadFile']) {
		const overrides = transport === 'request'
			? { request: ({ success }) => success({ statusCode: 401, data: {} }) }
			: { uploadFile: ({ success }) => success({ statusCode: 401, data: '{}' }) }
		const harness = storageUni(seedPrivateStorage(), overrides)
		const api = loadRequest(harness.uni)
		await assert.rejects(
			transport === 'request'
				? api.request({ url: '/private' })
				: api.uploadFile('/media/upload', 'wxfile://photo.jpg', { purpose: 'avatar-draft' }),
			(error) => error.statusCode === 401
		)
		assertPrivateStorageCleared(harness.storage)
		assert.deepEqual(harness.removedFiles, ['wxfile://old-avatar.jpg'])
	}
})

test('a delayed 401 from the previous account cannot clear the replacement session', async () => {
	let finishRequest
	const harness = storageUni(seedPrivateStorage(), {
		request({ success }) { finishRequest = success }
	})
	const api = loadRequest(harness.uni)
	const oldRequest = api.request({ url: '/previous-account' })

	api.setToken('replacement-token')
	harness.storage.set('birdora_user', { id: 'replacement-user' })
	finishRequest({ statusCode: 401, data: {} })

	await assert.rejects(oldRequest, (error) => error.statusCode === 401)
	assert.equal(api.getToken(), 'replacement-token')
	assert.equal(harness.storage.get('birdora_token'), 'replacement-token')
	assert.deepEqual(harness.storage.get('birdora_user'), { id: 'replacement-user' })
})

test('user cache and offline profile writes are unavailable without a token', async () => {
	const harness = storageUni(seedPrivateStorage(), {
		saveFile() { throw new Error('saveFile must not run for a guest') }
	})
	const user = loadUser(harness.uni, {
		getToken: () => '',
		toApiUrl: (value) => value,
		get: async () => ({}),
		put: async () => ({}),
		uploadProfileAvatar: async () => ({ id: 'unused' })
	})

	assert.deepEqual(user.getCachedUser(), {})
	assert.deepEqual(user.getPendingProfilePatch(), {})
	assert.deepEqual(user.setCachedUser({ id: 'should-not-stick' }), {})
	assert.equal(harness.storage.has('birdora_user'), false)

	const result = await user.saveProfilePatch({ nickname: '游客不应排队' })
	assert.equal(result.unauthorized, true)
	assert.deepEqual(result.user, {})
	await assert.rejects(user.persistAvatarFile('wxfile://guest.jpg'), (error) => error.statusCode === 401)
})

test('profile view models contain no demo identity or editable server-owned fields', () => {
	const { profile, profileRows, profileStats, buildProfileInfo } = loadProfileInfo()
	assert.equal(profile.name, '')
	assert.equal(profile.level, '')
	assert.equal(profile.id, '')
	assert.deepEqual(profileStats, [])
	assert.doesNotMatch(JSON.stringify(profileRows), /birdora-demo|观鸟爱好者|2023-03-15/)

	const info = buildProfileInfo({
		id: 'u1',
		publicId: 'private-id',
		nickname: '真实用户',
		level: 9,
		joinedAt: '2025-01-02'
	})
	const keys = info.rows.map((row) => row.key)
	assert.equal(keys.includes('level'), false)
	assert.equal(keys.includes('joinedAt'), false)
	assert.equal(buildProfileInfo({ id: 'u2' }).profile.level, '')
})

test('profile and direct private pages gate guests and preserve a safe login return route', () => {
	const profilePage = read('pages', 'profile', 'index.vue')
	const infoPage = read('subpackages', 'profile', 'info', 'index.vue')
	const achievementPage = read('subpackages', 'profile', 'achievement', 'index.vue')

	assert.match(profilePage, /v-if="!loggedIn"[^>]*class="profile-guest/)
	assert.match(profilePage, /<ProfileSummaryCard v-else/)
	assert.match(profilePage, /if \(!getToken\(\)\)[\s\S]+openLogin\(item\.url\)/)
	assert.match(profilePage, /encodeURIComponent\(target\)/)
	assert.doesNotMatch(profilePage, /复盘管理|\/subpackages\/assets\/review\/index/)

	for (const [source, path] of [
		[infoPage, '/subpackages/profile/info/index'],
		[achievementPage, '/subpackages/profile/achievement/index']
	]) {
		assert.match(source, /v-if="!loggedIn"[^>]*class="login-gate/)
		assert.match(source, /getToken\(\)/)
		assert.match(source, new RegExp(path.replaceAll('/', '\\/')))
		assert.match(source, /encodeURIComponent\(/)
	}

	assert.doesNotMatch(infoPage, /item\.key === 'level'|key: 'joinedAt'/)
	assert.doesNotMatch(achievementPage, /import \{[^}]*achievementSummary/)
	assert.match(achievementPage, /只展示服务端返回的真实成就/)
})
