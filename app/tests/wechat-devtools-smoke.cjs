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
		async action(page) {
			const input = await page.$('.search-bar__input')
			const button = await page.$('.search-bar__button')
			if (!input || !button) return { ok: false, detail: 'search controls missing' }
			await input.input('翠鸟')
			await button.tap()
			await page.waitFor(1800)
			const firstName = await page.$('.species-card__name')
			const text = firstName ? await firstName.text() : ''
			return { ok: text.includes('翠'), detail: text }
		}
	},
	{
		name: 'diary-guest',
		path: '/pages/diary/index',
		selectors: ['.diary-page', '.login-card', '.bottom-nav']
	},
	{
		name: 'profile-guest',
		path: '/pages/profile/index',
		selectors: ['.profile-page', '.profile-card', '.profile-sections', '.bottom-nav'],
		async action(page, miniProgram) {
			const rows = await page.$$('.profile-menu__row')
			const activeItem = await page.$('.bottom-nav__item--active')
			const bottomNav = await page.$('.bottom-nav')
			const activeText = activeItem ? await activeItem.text() : ''
			if (rows.length !== 5 || !bottomNav) {
				return { ok: false, detail: `profile elements missing; menu rows: ${rows.length}` }
			}
			const [lastRowOffset, lastRowSize, navOffset] = await Promise.all([
				rows[4].offset(), rows[4].size(), bottomNav.offset()
			])
			const dockClear = lastRowOffset.top + lastRowSize.height <= navOffset.top
			await rows[3].tap()
			const target = await waitForPath(miniProgram, 'subpackages/profile/info/index')
			const ok = target.path === 'subpackages/profile/info/index' && activeText.includes('我的') && dockClear
			if (target.path === 'subpackages/profile/info/index') {
				await miniProgram.navigateBack()
				await new Promise((resolve) => setTimeout(resolve, 800))
			}
			return { ok, detail: `${activeText} -> ${target.path}; Dock clear: ${dockClear}` }
		}
	},
	{
		name: 'recognition',
		path: '/subpackages/recognition/index',
		selectors: ['.recognition-page', '.recognition-login-card', '.bottom-nav'],
		async action(page, miniProgram) {
			const loginButton = await page.$('.primary-button')
			if (!loginButton) return { ok: false, detail: 'login button missing' }
			await loginButton.tap()
			await page.waitFor(1200)
			const target = await miniProgram.currentPage()
			const ok = target.path === 'pages/auth/welcome'
			if (ok) await miniProgram.navigateBack()
			return { ok, detail: target.path }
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
