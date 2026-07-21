const fs = require('node:fs')
const path = require('node:path')

if (process.env.ALLOW_LIVE_AUTH_SMOKE !== '1') {
	throw new Error('Set ALLOW_LIVE_AUTH_SMOKE=1 to acknowledge this production authentication smoke test')
}

const automatorRoot = process.env.MINIPROGRAM_AUTOMATOR_ROOT
const automationEndpoint = process.env.WECHAT_AUTOMATION_ENDPOINT
const credentialFile = process.env.WECHAT_CREDENTIAL_FILE
const apiBase = process.env.BIRDORA_API_BASE || 'https://api.birdai-glasses.com/api'
const skipOfficialCheck = process.env.LIVE_AUTH_SKIP_OFFICIAL === '1'
const requestTimeoutMs = Number(process.env.LIVE_AUTH_REQUEST_TIMEOUT_MS || 15000)

let currentStage = 'configuration'

if (!automatorRoot || !automationEndpoint || !credentialFile) {
	throw new Error('Missing automator, endpoint or credential file configuration')
}
if (!Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs < 1000 || requestTimeoutMs > 60000) {
	throw new Error('LIVE_AUTH_REQUEST_TIMEOUT_MS must be between 1000 and 60000')
}

function readCredentials(file) {
	const pairs = {}
	for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
		const match = line.match(/^\s*([^:=：]+)\s*[:=：]\s*(.*?)\s*$/)
		if (match) pairs[match[1].trim().toLowerCase()] = match[2]
	}
	return { appid: pairs.id || '', secret: pairs.password || '' }
}

async function jsonRequest(url, options = {}) {
	const response = await fetch(url, {
		...options,
		signal: AbortSignal.timeout(requestTimeoutMs)
	})
	let body = null
	try { body = await response.json() } catch (error) {}
	return { status: response.status, ok: response.ok, body }
}

async function main() {
	currentStage = 'credential-validation'
	const credentials = readCredentials(credentialFile)
	const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'manifest.json'), 'utf8'))
	if (credentials.appid !== manifest['mp-weixin'].appid || !/^[0-9a-fA-F]{32}$/.test(credentials.secret)) {
		throw new Error('Credential file does not match the configured mini program')
	}

	currentStage = 'devtools-connect'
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
		if (!skipOfficialCheck) {
			currentStage = 'official-code2session'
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
		}

		currentStage = 'production-login'
		const productionLogin = await miniProgram.callWxMethod('login')
		if (!productionLogin || !productionLogin.code) throw new Error('Second wx.login did not return a code')
		const session = await jsonRequest(apiBase + '/auth/wx-login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: productionLogin.code })
		})
		const payload = session.body && session.body.data
		report.productionLoginOk = session.ok && session.body && session.body.code === 0 && payload && Boolean(payload.token) && Boolean(payload.user)
		if (!report.productionLoginOk) {
			process.stderr.write(JSON.stringify({
				ok: false,
				failure: 'Production WeChat login failed',
				officialCodeSessionOk: report.officialCodeSessionOk,
				production: {
					httpStatus: session.status,
					code: session.body && session.body.code,
					message: session.body && session.body.message
				}
			}) + '\n')
			process.exitCode = 1
			return
		}

		const authHeader = { Authorization: 'Bearer ' + payload.token }
		currentStage = 'production-profile'
		const profile = await jsonRequest(apiBase + '/auth/me', { headers: authHeader })
		report.authenticatedProfileOk = profile.ok && profile.body && profile.body.code === 0 && Boolean(profile.body.data)

		currentStage = 'production-diary'
		const diary = await jsonRequest(apiBase + '/observations?size=1', { headers: authHeader })
		report.privateDiaryAuthorizationOk = diary.ok && diary.body && diary.body.code === 0 && diary.body.data && Array.isArray(diary.body.data.items)
	} finally {
		miniProgram.disconnect()
	}

	process.stdout.write(JSON.stringify(report, null, 2) + '\n')
	const requiredChecks = skipOfficialCheck
		? [report.credentialMatchesManifest, report.productionLoginOk, report.authenticatedProfileOk, report.privateDiaryAuthorizationOk]
		: Object.values(report)
	if (!requiredChecks.every(Boolean)) process.exitCode = 1
}

main().catch((error) => {
	process.stderr.write(JSON.stringify({ ok: false, stage: currentStage, failure: error.message }) + '\n')
	process.exitCode = 1
})
