const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const test = require('node:test')
const assert = require('node:assert/strict')

const appRoot = join(__dirname, '..')

test('all WeChat environments use the production HTTPS API endpoint', () => {
	const environments = require('../common/apiEnvironments.json')
	assert.deepEqual(Object.keys(environments).sort(), ['develop', 'release', 'trial'])
	for (const [environment, endpoint] of Object.entries(environments)) {
		assert.match(endpoint, /^https:\/\//, `${environment} must use HTTPS`)
		assert.doesNotMatch(endpoint, /localhost|127\.0\.0\.1/i)
		assert.match(endpoint, /\/api\/?$/)
	}
})

test('WeChat login verifies the issued token with an authenticated endpoint', () => {
	const source = readFileSync(join(appRoot, 'common', 'auth.js'), 'utf8')
	const exchangeIndex = source.indexOf("post('/auth/wx-login'")
	const tokenIndex = source.indexOf('setToken(session.token)')
	const verificationIndex = source.indexOf("get('/auth/me')")

	assert.ok(exchangeIndex >= 0)
	assert.ok(tokenIndex > exchangeIndex)
	assert.ok(verificationIndex > tokenIndex)
	assert.match(source, /clearSession\(\)/)
})
