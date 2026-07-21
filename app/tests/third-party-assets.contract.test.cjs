const assert = require('node:assert/strict')
const { existsSync, readFileSync } = require('node:fs')
const { join } = require('node:path')
const test = require('node:test')

const repositoryRoot = join(__dirname, '..', '..')
const documentation = readFileSync(join(repositoryRoot, 'docs', 'THIRD_PARTY_ASSETS.md'), 'utf8')
const license = readFileSync(join(repositoryRoot, 'docs', 'licenses', 'PHOSPHOR-ICONS-LICENSE.txt'), 'utf8')
const addedPhosphorIcons = [
	'arrow-circle-up.svg',
	'binoculars.svg',
	'caret-down-light.svg',
	'caret-left-white.svg',
	'code.svg',
	'device-mobile.svg',
	'envelope.svg',
	'eye.svg',
	'eye-slash.svg',
	'hard-drives.svg',
	'lock-key.svg'
]

test('new Phosphor SVG assets are present and attributed to the MIT source', () => {
	for (const filename of addedPhosphorIcons) {
		assert.ok(existsSync(join(repositoryRoot, 'app', 'static', 'birdora', 'icons', filename)), `${filename} must exist`)
		assert.match(documentation, new RegExp(`app/static/birdora/icons/${filename.replace('.', '\\.')}`))
	}

	assert.match(documentation, /github\.com\/phosphor-icons\/core\/tree\/2b75f3ad12b420c9504ef05df8d2564a28f8500e\/assets\/regular/)
	assert.match(documentation, /MIT License/)
	assert.ok(existsSync(join(repositoryRoot, 'docs', 'licenses', 'PHOSPHOR-ICONS-LICENSE.txt')))
	assert.match(license, /^MIT License/m)
	assert.match(license, /Copyright \(c\) 2023 Phosphor Icons/)
})
