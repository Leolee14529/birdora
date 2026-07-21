const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')

function exists(relativePath) {
	return fs.existsSync(path.join(appRoot, relativePath))
}

function read(relativePath) {
	return fs.readFileSync(path.join(appRoot, relativePath), 'utf8')
}

test('achievement and review images are owned by their feature subpackages', () => {
	for (let number = 1; number <= 6; number += 1) {
		const filename = `achievement-badge-${number}.png`
		assert.equal(exists(`subpackages/profile/static/birdora/achievement/${filename}`), true)
		assert.equal(exists(`static/birdora/${filename}`), false)
	}

	for (const filename of ['review-hero.jpg', 'review-thumb-1.jpg']) {
		assert.equal(exists(`subpackages/assets/static/birdora/review/${filename}`), true)
		assert.equal(exists(`static/birdora/review/${filename}`), false)
	}
})

test('runtime references use subpackage paths and Weixin subpackage optimization', () => {
	const achievements = read('common/achievements.js')
	const reviews = read('common/reviewAssets.js')
	const manifest = JSON.parse(read('manifest.json'))

	assert.match(achievements, /\/subpackages\/profile\/static\/birdora\/achievement/)
	assert.doesNotMatch(achievements, /['"]\/static\/birdora\/achievement-badge-/)
	assert.match(reviews, /\/subpackages\/assets\/static\/birdora\/review/)
	assert.doesNotMatch(reviews, /['"]\/static\/birdora\/review/)
	assert.equal(manifest['mp-weixin'].optimization.subPackages, true)
})
