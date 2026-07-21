<template>
	<image :src="resolvedSrc" :mode="mode" :lazy-load="lazyLoad" :aria-label="ariaLabel" @error="useFallback" />
</template>

<script>
import { resolvePrivateMedia } from '@/common/privateMedia.js'
import { clearPrivateMediaCache } from '@/common/privateMedia.js'
import { SESSION_CLEARED_EVENT } from '@/common/request.js'

export default {
	name: 'PrivateMediaImage',
	props: {
		src: { type: String, default: '' },
		fallback: { type: String, default: '/static/birdora/diary-placeholder.svg' },
		mode: { type: String, default: 'aspectFill' },
		lazyLoad: { type: Boolean, default: true },
		ariaLabel: { type: String, default: '私人观鸟日记照片' }
	},
	data() {
		return { resolvedSrc: this.fallback, loadVersion: 0 }
	},
	created() {
		if (typeof uni.$on === 'function') uni.$on(SESSION_CLEARED_EVENT, this.clearSessionImage)
	},
	watch: {
		src: {
			immediate: true,
			handler() { this.load() }
		}
	},
	beforeUnmount() {
		this.loadVersion += 1
		if (typeof uni.$off === 'function') uni.$off(SESSION_CLEARED_EVENT, this.clearSessionImage)
	},
	methods: {
		clearSessionImage() {
			this.loadVersion += 1
			this.resolvedSrc = this.fallback
			clearPrivateMediaCache()
		},
		async load() {
			const version = ++this.loadVersion
			this.resolvedSrc = this.fallback
			try {
				const source = await resolvePrivateMedia(this.src, this.fallback)
				if (version === this.loadVersion) this.resolvedSrc = source || this.fallback
			} catch (error) {
				if (version === this.loadVersion) this.resolvedSrc = this.fallback
			}
		},
		useFallback() {
			this.resolvedSrc = this.fallback
		}
	}
}
</script>
