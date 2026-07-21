const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const appRoot = path.resolve(__dirname, '..')
const sourceExtensions = new Set(['.vue', '.js', '.css', '.json'])
const ignoredDirectories = new Set(['tests', 'node_modules', 'unpackage'])

function read(relativePath) {
	return fs.readFileSync(path.join(appRoot, relativePath), 'utf8')
}

function stripExports(source) {
	return source.replace(/\bexport\s+(?=(?:const|function|async\s+function)\b)/g, '')
}

function loadAvatarUpload(uploadFile) {
	let source = read('common/profileAvatarUpload.js')
	source = source.replace(
		/import \{ uploadFile \} from '@\/common\/request\.js'/,
		'const uploadFile = __uploadFile'
	)
	source = stripExports(source)
	source += '\nmodule.exports = { uploadProfileAvatar }\n'
	const module = { exports: {} }
	new Function('__uploadFile', 'module', 'exports', source)(uploadFile, module, module.exports)
	return module.exports
}

function collectSources(directory) {
	return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		if (entry.isDirectory() && ignoredDirectories.has(entry.name)) return []
		const fullPath = path.join(directory, entry.name)
		if (entry.isDirectory()) return collectSources(fullPath)
		return sourceExtensions.has(path.extname(entry.name)) ? [fullPath] : []
	})
}

test('avatar upload uses one authenticated multipart request guarded by the active session', async () => {
	const events = []
	const uploadFile = async (url, path, formData) => {
		events.push(['upload', url, path, formData])
		return { id: 'media-1' }
	}
	const { uploadProfileAvatar } = loadAvatarUpload(uploadFile)
	const result = await uploadProfileAvatar('wxfile://avatar.png', () => events.push('guard'))

	assert.deepEqual(events, [
		'guard',
		['upload', '/media/upload', 'wxfile://avatar.png', { purpose: 'avatar-draft' }],
		'guard'
	])
	assert.deepEqual(result, { id: 'media-1' })
})

test('avatar upload source cannot restore presigned URLs, external PUTs, or client file claims', () => {
	const source = read('common/profileAvatarUpload.js')
	assert.match(source, /uploadFile\('\/media\/upload', path, \{ purpose: 'avatar-draft' \}\)/)
	assert.doesNotMatch(source, /media\/presign|uploadUrl|objectKey|getFileSystemManager|readFile/)
	assert.doesNotMatch(source, /method:\s*['"]PUT['"]|mimeType|byteLength|Content-Type/)
})

test('app Vue, JavaScript, CSS and JSON sources stay within 300 lines', () => {
	const oversized = collectSources(appRoot).flatMap((file) => {
		const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).length
		return lines > 300 ? [`${path.relative(appRoot, file)} (${lines})`] : []
	})
	assert.deepEqual(oversized, [])
})
