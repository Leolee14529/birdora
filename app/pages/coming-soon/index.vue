<template>
	<view class="page-shell coming-soon-page">
		<AppHeader :title="title" />
		<ComingSoon emoji="📍" />
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import ComingSoon from '@/components/common/ComingSoon.vue'

export default {
	components: { AppHeader, ComingSoon },
	data() {
		return {
			title: '功能'
		}
	},
	onLoad(query) {
		if (query && query.title) {
			this.title = decodeURIComponent(query.title)
		}
	}
}
</script>
