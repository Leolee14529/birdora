const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')
const read = (relativePath) => fs.readFileSync(path.join(appRoot, relativePath), 'utf8')

test('private diary photos download with the current JWT before image rendering', () => {
	const request = read('common/request.js')
	const media = read('common/privateMedia.js')
	const component = read('components/common/PrivateMediaImage.vue')

	assert.match(request, /downloadAuthenticatedFile/)
	assert.match(request, /uni\.downloadFile/)
	assert.match(request, /Authorization: 'Bearer ' \+ expectedToken/)
	assert.match(request, /getToken\(\) !== expectedToken/)
	assert.match(request, /url\.startsWith\(API_ORIGIN \+ '\/'\)/)
	assert.match(request, /拒绝向非 Birdora 服务发送登录凭证/)
	assert.match(request, /uni\.\$emit\(SESSION_CLEARED_EVENT\)/)
	assert.match(media, /PRIVATE_MEDIA_PATH/)
	assert.match(media, /LOCAL_MEDIA_PATH/)
	assert.match(media, /content\|public/)
	assert.match(media, /if \(LOCAL_MEDIA_PATH\.test\(source\)\) return source/)
	assert.match(media, /if \(!isPrivateMediaUrl\(url\)\) return fallback/)
	assert.match(media, /value\.startsWith\(`\$\{API_ORIGIN\}\/api\/`\)/)
	assert.match(media, /downloadAuthenticatedFile\(url, token\)/)
	assert.match(component, /resolvePrivateMedia/)
	assert.match(component, /version === this\.loadVersion/)
	assert.match(component, /uni\.\$on\(SESSION_CLEARED_EVENT, this\.clearSessionImage\)/)
	assert.match(component, /clearPrivateMediaCache\(\)/)
})

test('all private media surfaces authenticate before rendering', () => {
	const group = read('components/diary/DiaryGroup.vue')
	const diaryDetail = read('subpackages/diary/detail.vue')
	const reviewCard = read('components/assets/ReviewRecordCard.vue')
	const reviewDetail = read('subpackages/assets/review/detail.vue')
	const profileCard = read('components/profile/ProfileSummaryCard.vue')
	const userSummary = read('components/profile/UserSummary.vue')

	assert.match(group, /<PrivateMediaImage[^>]+:src="(?:item\.)?record\.image"/)
	assert.match(diaryDetail, /<PrivateMediaImage[^>]+:src="entry\.image"/)
	assert.match(reviewCard, /<PrivateMediaImage[\s\S]+:src="record\.image"/)
	assert.match(reviewDetail, /<PrivateMediaImage[\s\S]+:src="record\.image"/)
	assert.match(profileCard, /<PrivateMediaImage[\s\S]+:src="safeUser\.avatarUrl"/)
	assert.match(userSummary, /<PrivateMediaImage[\s\S]+:src="profile\.avatar"/)
	assert.match(reviewCard, /fallback="\/subpackages\/assets\/static\/birdora\/review\/review-thumb-1\.jpg"/)
	assert.match(reviewDetail, /:fallback="reviewFallback"/)
	assert.doesNotMatch(group, /<image[^>]+:src="record\.image"/)
	assert.doesNotMatch(diaryDetail, /<image[^>]+:src="entry\.image"/)
	assert.doesNotMatch(reviewCard, /<image[^>]+:src="record\.image"/)
	assert.doesNotMatch(reviewDetail, /<image[^>]+:src="record\.image"/)
	assert.doesNotMatch(profileCard, /<image[^>]+:src="(?:avatarSrc|safeUser\.avatarUrl)"/)
	assert.doesNotMatch(userSummary, /<image[^>]+:src="profile\.avatar"/)
})

test('no Vue template embeds a protected media endpoint in a native image', () => {
	function walkVueFiles(directory) {
		return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
			const absolute = path.join(directory, entry.name)
			if (entry.isDirectory() && entry.name !== 'unpackage') return walkVueFiles(absolute)
			return entry.isFile() && entry.name.endsWith('.vue') ? [absolute] : []
		})
	}

	for (const absolute of walkVueFiles(appRoot)) {
		const source = fs.readFileSync(absolute, 'utf8')
		assert.doesNotMatch(
			source,
			/<image\b[^>]*(?:src|:src)=["'][^"']*\/api\/media\/(?:content|public)\//,
			`${path.relative(appRoot, absolute)} directly embeds protected media`
		)
	}
})
