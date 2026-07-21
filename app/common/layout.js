let cachedHeaderInsets = null

function readWindowInfo() {
	if (typeof uni.getWindowInfo === 'function') return uni.getWindowInfo()
	return typeof uni.getSystemInfoSync === 'function' ? uni.getSystemInfoSync() : {}
}

export function getHeaderInsets() {
	if (cachedHeaderInsets) return cachedHeaderInsets
	const windowInfo = readWindowInfo()
	let topOffset = (windowInfo.statusBarHeight || 20) + 4
	let rightInset = 0

	try {
		const menuRect = uni.getMenuButtonBoundingClientRect()
		if (menuRect && menuRect.bottom) {
			topOffset = menuRect.top
			rightInset = Math.max(0, (windowInfo.windowWidth || 0) - menuRect.left - 2)
		}
	} catch (error) {
		// Web 与较低基础库没有小程序胶囊信息，沿用安全默认值。
	}

	cachedHeaderInsets = { topOffset, rightInset }
	return cachedHeaderInsets
}

export function clearHeaderInsetsCache() {
	cachedHeaderInsets = null
}
