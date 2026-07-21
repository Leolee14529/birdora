const fs = require('node:fs')
const path = require('node:path')

if (process.env.ALLOW_LIVE_AUTH_SMOKE !== '1') {
	throw new Error('Set ALLOW_LIVE_AUTH_SMOKE=1 to acknowledge this production authentication smoke test')
}

const automatorRoot = process.env.MINIPROGRAM_AUTOMATOR_ROOT
const automationEndpoint = process.env.WECHAT_AUTOMATION_ENDPOINT
const credentialFile = process.env.WECHAT_CREDENTIAL_FILE
const apiBase = process.env.BIRDORA_API_BASE || 'https://api.birdai-glasses.com/api'

if (!automatorRoot || !automationEndpoint || !credentialFile) {
	throw new Error('Missing automator, endpoint or credential file configuration')
}

function readCredentials(file) {
	const pairs = {}
	for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
		const match = line.match(/^\s*([^:=：]+)\s*[:=：]\s*(.*?)\s*$/)
		if (match) pairs[match[1].trim().toLowerCase()] = match[2]
	}
	return { appid: pairs.id || '', secret: pairs.password || '' }
}

async function jsonRequest(url, options) {
	const response = await fetch(url, options)
	let body = null
	try { body = await response.json() } catch (error) {}
	return { status: response.status, ok: response.ok, body }
}

async function main() {
	const credentials = readCredentials(credentialFile)
	const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'manifest.json'), 'utf8'))
	if (credentials.appid !== manifest['mp-weixin'].appid || !/^[0-9a-fA-F]{32}$/.test(credentials.secret)) {
		throw new Error('Credential file does not match the configured mini program')
	}

	const automator = require(path.join(automatorRoot, 'node_modules', 'miniprogram-automator'))
	const miniProgram = await automator.connect({ wsEndpoint: automationEndpoint })
	const report = {
		credentialMatchesManifest: true,
		officialCodeSessionOk: false,
		productionLoginOk: false,
		authenticatedProfileOk: false,
		privateDiaryAuthorizationOk: false
	}

	try {
		const officialLogin = await miniProgram.callWxMethod('login')
		if (!officialLogin || !officialLogin.code) throw new Error('wx.login did not return a code')
		const officialUrl = new URL('https://api.weixin.qq.com/sns/jscode2session')
		officialUrl.searchParams.set('appid', credentials.appid)
		officialUrl.searchParams.set('secret', credentials.secret)
		officialUrl.searchParams.set('js_code', officialLogin.code)
		officialUrl.searchParams.set('grant_type', 'authorization_code')
		const official = await jsonRequest(officialUrl)
		report.officialCodeSessionOk = official.ok && official.body && !official.body.errcode && Boolean(official.body.openid) && Boolean(official.body.session_key)
		if (!report.officialCodeSessionOk) throw new Error('Official code2Session validation failed')

		const productionLogin = await miniProgram.callWxMethod('login')
		if (!productionLogin || !productionLogin.code) throw new Error('Second wx.login did not return a code')
		const session = await jsonRequest(apiBase + '/auth/wx-login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: productionLogin.code })
		})
		const payload = session.body && session.body.data
		report.productionLoginOk = session.ok && session.body && session.body.code === 0 && payload && Boolean(payload.token) && Boolean(payload.user)
		if (!report.productionLoginOk) throw new Error('Production WeChat login failed')

		const authHeader = { Authorization: 'Bearer ' + payload.token }
		const profile = await jsonRequest(apiBase + '/auth/me', { headers: authHeader })
		report.authenticatedProfileOk = profile.ok && profile.body && profile.body.code === 0 && Boolean(profile.body.data)

		const diary = await jsonRequest(apiBase + '/observations?size=1', { headers: authHeader })
		report.privateDiaryAuthorizationOk = diary.ok && diary.body && diary.body.code === 0 && diary.body.data && Array.isArray(diary.body.data.items)
	} finally {
		miniProgram.disconnect()
	}

	process.stdout.write(JSON.stringify(report, null, 2) + '\n')
	if (!Object.values(report).every(Boolean)) process.exitCode = 1
}

main().catch((error) => {
	process.stderr.write(JSON.stringify({ ok: false, failure: error.message }) + '\n')
	process.exitCode = 1
})
