const fs = require('node:fs')
const path = require('node:path')

const automatorRoot = process.env.MINIPROGRAM_AUTOMATOR_ROOT
const cliPath = process.env.WECHAT_DEVTOOLS_CLI
const projectPath = process.env.WECHAT_MINIPROGRAM_PROJECT
const outputDir = process.env.WECHAT_SMOKE_OUTPUT
const automationEndpoint = process.env.WECHAT_AUTOMATION_ENDPOINT
const requestedRoutes = String(process.env.WECHAT_SMOKE_ROUTES || '').split(',').map((value) => value.trim()).filter(Boolean)

if (!automatorRoot || !cliPath || !projectPath || !outputDir) {
	throw new Error('Missing one of MINIPROGRAM_AUTOMATOR_ROOT, WECHAT_DEVTOOLS_CLI, WECHAT_MINIPROGRAM_PROJECT or WECHAT_SMOKE_OUTPUT')
}

const automator = require(path.join(automatorRoot, 'node_modules', 'miniprogram-automator'))

async function waitForPath(miniProgram, expectedPath, timeout = 4000) {
	const deadline = Date.now() + timeout
	let current = await miniProgram.currentPage()
	while (current.path !== expectedPath && Date.now() < deadline) {
		await new Promise((resolve) => setTimeout(resolve, 200))
		current = await miniProgram.currentPage()
	}
	return current
}

const routes = [
	{
		name: 'home',
		path: '/pages/home/index',
		selectors: ['.home-page', '.hero-card', '.bird-card', '.bottom-nav']
	},
	{
		name: 'species',
		path: '/subpackages/species/index',
		selectors: ['.species-page', '.search-bar', '.species-card'],
		async action(page, miniProgram) {
			const input = await page.$('.search-bar__input')
			const button = await page.$('.search-bar__button')
			if (!input || !button) return { ok: false, detail: 'search controls missing' }
			await input.input('翠鸟')
			await button.tap()
			await page.waitFor(1800)
			const firstName = await page.$('.species-card__name')
			const firstCard = await page.$('.species-card')
			const text = firstName ? await firstName.text() : ''
			if (!firstCard || !text.includes('翠')) return { ok: false, detail: text || 'result missing' }
			await firstCard.tap()
			const detailPage = await waitForPath(miniProgram, 'subpackages/species/detail')
			await detailPage.waitFor(1800)
			const portrait = await detailPage.$('.portrait-card')
			const taxonomy = await detailPage.$('.taxonomy')
			const scrollTop = Number(await detailPage.scrollTop())
			const detailOk = detailPage.path === 'subpackages/species/detail' && scrollTop <= 1 && Boolean(portrait && taxonomy)
			if (detailOk) {
				await miniProgram.screenshot({ path: path.join(outputDir, 'species-detail.png') })
				await miniProgram.navigateBack()
			}
			return { ok: detailOk, detail: `${text} -> ${detailPage.path}; scrollTop=${scrollTop}` }
		}
	},
	{
		name: 'diary-guest',
		path: '/pages/diary/index',
		selectors: ['.diary-page', '.bottom-nav'],
		async action(page) {
			const loginCard = await page.$('.login-card')
			const diaryTools = await page.$('.diary-tools')
			return {
				ok: Boolean(loginCard || diaryTools),
				detail: loginCard ? 'guest gate visible' : 'signed-in diary visible'
			}
		}
	},
	{
		name: 'profile-guest',
		path: '/pages/profile/index',
		selectors: ['.profile-page', '.profile-sections', '.bottom-nav'],
		async action(page, miniProgram) {
			const rows = await page.$$('.profile-menu__row')
			const guestGate = await page.$('.profile-guest')
			const summary = await page.$('.profile-card')
			if (rows.length !== 4 || (!guestGate && !summary)) {
				return { ok: false, detail: `profile elements missing; menu rows: ${rows.length}` }
			}
			await rows[2].tap()
			const expected = guestGate ? 'pages/auth/welcome' : 'subpackages/profile/info/index'
			const target = await waitForPath(miniProgram, expected)
			const ok = target.path === expected
			if (ok) {
				await miniProgram.navigateBack()
				await new Promise((resolve) => setTimeout(resolve, 800))
			}
			return { ok, detail: `${guestGate ? 'guest' : 'signed-in'} -> ${target.path}` }
		}
	},
	{
		name: 'recognition',
		path: '/pages/recognition/index',
		selectors: ['.recognition-page', '.bottom-nav'],
		async action(page, miniProgram) {
			const loginCard = await page.$('.recognition-login-card')
			if (loginCard) {
				const loginButton = await page.$('.recognition-login-card .primary-button')
				if (!loginButton) return { ok: false, detail: 'login button missing' }
				await loginButton.tap()
				await page.waitFor(1200)
				const target = await miniProgram.currentPage()
				const ok = target.path === 'pages/auth/welcome'
				if (ok) await miniProgram.navigateBack()
				return { ok, detail: `guest -> ${target.path}` }
			}
			const photoCard = await page.$('.recognition-card')
			const unavailable = await page.$('.service-state--unavailable')
			const sourceActions = await page.$('.source-actions')
			return {
				ok: Boolean(photoCard && (unavailable || sourceActions)),
				detail: unavailable ? 'signed-in; service unavailable state visible' : 'signed-in; source actions visible'
			}
		}
	}
]

async function main() {
	fs.mkdirSync(outputDir, { recursive: true })
	const exceptions = []
	const consoleEvents = []
	const report = { startedAt: new Date().toISOString(), ok: false, routes: [], exceptions, consoleEvents }
	let miniProgram

	try {
		miniProgram = automationEndpoint
			? await automator.connect({ wsEndpoint: automationEndpoint })
			: await automator.launch({
				cliPath,
				projectPath,
				trustProject: true,
				timeout: 60000
			})
		miniProgram.on('exception', (event) => exceptions.push(event))
		miniProgram.on('console', (event) => consoleEvents.push(event))

		const selectedRoutes = requestedRoutes.length ? routes.filter((route) => requestedRoutes.includes(route.name)) : routes
		for (const route of selectedRoutes) {
			const startedAt = Date.now()
			const page = await miniProgram.reLaunch(route.path)
			await page.waitFor(1800)
			const selectors = {}
			for (const selector of route.selectors) selectors[selector] = Boolean(await page.$(selector))
			const currentPage = await miniProgram.currentPage()
			const action = route.action ? await route.action(page, miniProgram) : { ok: true, detail: 'not-required' }
			const result = {
				name: route.name,
				expectedPath: route.path.replace(/^\//, ''),
				actualPath: currentPage.path,
				navigation: 'reLaunch',
				selectors,
				action,
				durationMs: Date.now() - startedAt
			}
			result.ok = result.actualPath === result.expectedPath && Object.values(selectors).every(Boolean) && action.ok
			report.routes.push(result)
			await miniProgram.screenshot({ path: path.join(outputDir, route.name + '.png') })
		}

		report.ok = report.routes.every((route) => route.ok) && exceptions.length === 0
	} catch (error) {
		report.failure = error && error.stack ? error.stack : String(error)
	} finally {
		report.finishedAt = new Date().toISOString()
		fs.writeFileSync(path.join(outputDir, 'report.json'), JSON.stringify(report, null, 2))
		if (miniProgram) miniProgram.disconnect()
	}

	process.stdout.write(JSON.stringify(report, null, 2) + '\n')
	if (!report.ok) process.exitCode = 1
}

main()
