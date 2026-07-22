const path = require('node:path')

if (process.env.ALLOW_LOCAL_AUTH_SMOKE !== '1') {
	throw new Error('Set ALLOW_LOCAL_AUTH_SMOKE=1 to run the loopback-only login smoke test')
}

const automatorRoot = process.env.MINIPROGRAM_AUTOMATOR_ROOT
const automationEndpoint = process.env.WECHAT_AUTOMATION_ENDPOINT
if (!automatorRoot || !automationEndpoint) throw new Error('Missing automator or endpoint configuration')

const automator = require(path.join(automatorRoot, 'node_modules', 'miniprogram-automator'))

async function waitForPath(miniProgram, expectedPath, timeout = 12000) {
	const deadline = Date.now() + timeout
	let current = await miniProgram.currentPage()
	while (current.path !== expectedPath && Date.now() < deadline) {
		await new Promise((resolve) => setTimeout(resolve, 250))
		current = await miniProgram.currentPage()
	}
	return current
}

async function main() {
	const miniProgram = await automator.connect({ wsEndpoint: automationEndpoint })
	const exceptions = []
	miniProgram.on('exception', (event) => exceptions.push(event))
	try {
		const page = await miniProgram.reLaunch('/pages/auth/welcome')
		await page.waitFor(1000)
		const agreement = await page.$('.agreement')
		const loginButton = await page.$('.wechat-login__primary')
		if (!agreement || !loginButton) throw new Error('Local login controls are missing')
		await agreement.tap()
		await page.waitFor(300)
		await loginButton.tap()
		const current = await waitForPath(miniProgram, 'pages/home/index')
		const report = {
			ok: current.path === 'pages/home/index' && exceptions.length === 0,
			actualPath: current.path,
			controlsFound: true,
			exceptions
		}
		process.stdout.write(JSON.stringify(report, null, 2) + '\n')
		if (!report.ok) process.exitCode = 1
	} finally {
		miniProgram.disconnect()
	}
}

main().catch((error) => {
	process.stderr.write(JSON.stringify({ ok: false, failure: error.message }) + '\n')
	process.exitCode = 1
})
