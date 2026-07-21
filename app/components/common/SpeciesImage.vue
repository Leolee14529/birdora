<template>
	<view class="species-image">
		<image
			v-if="showPhoto"
			class="species-image__photo"
			:src="displaySrc"
			:mode="mode"
			lazy-load
			:aria-label="`${name || '鸟种'}照片`"
			@load="handleLoad"
			@error="handleError"
		/>
		<view v-else class="species-image__placeholder" aria-role="img" :aria-label="`${name || '鸟种'}暂无可靠照片`">
			<image class="species-image__brand" src="/static/birdora/ui-bird-logo.png" mode="aspectFit" aria-hidden="true" />
		</view>
	</view>
</template>

<script>
export default {
	name: 'SpeciesImage',
	props: {
		src: { type: String, default: '' },
		name: { type: String, default: '' },
		hasPhoto: { type: Boolean, default: true },
		fallbackSrc: { type: String, default: '' },
		mode: { type: String, default: 'aspectFill' }
	},
	data() {
		return { failed: false, useFallback: false }
	},
	computed: {
		displaySrc() {
			return this.useFallback ? this.fallbackSrc : this.src
		},
		showPhoto() {
			return this.hasPhoto && Boolean(this.displaySrc) && !this.failed
		}
	},
	methods: {
		resetImage() {
			this.failed = false
			this.useFallback = false
			this.$emit('state-change', 'loading')
		},
		handleLoad() {
			this.$emit('state-change', this.useFallback ? 'fallback' : 'primary')
		},
		handleError() {
			if (!this.useFallback && this.fallbackSrc && this.fallbackSrc !== this.src) {
				this.useFallback = true
				this.$emit('state-change', 'loading-fallback')
				return
			}
			this.failed = true
			this.$emit('state-change', 'placeholder')
		}
	},
	watch: {
		src() { this.resetImage() },
		fallbackSrc() { this.resetImage() },
		hasPhoto() { this.resetImage() }
	}
}
</script>

<style scoped>
.species-image,
.species-image__photo,
.species-image__placeholder {
	width: 100%;
	height: 100%;
}

.species-image__placeholder {
	display: flex;
	align-items: center;
	justify-content: center;
	background: linear-gradient(145deg, var(--bd-brand-800, #244e3e), var(--bd-brand-400, #6f8f7d));
}

.species-image__brand {
	width: 46%;
	height: 46%;
	opacity: 0.72;
}
</style>
