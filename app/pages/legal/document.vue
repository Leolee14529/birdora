<template>
	<view class="page-shell legal-page">
		<AppHeader :title="doc.title" />

		<view class="legal-page__body">
			<text class="legal-page__updated">更新日期：{{ doc.updated }}</text>
			<text class="legal-page__intro">{{ doc.intro }}</text>

			<view class="legal-page__section" v-for="(sec, i) in doc.sections" :key="i">
				<text class="legal-page__heading">{{ sec.heading }}</text>
				<text class="legal-page__para" v-for="(p, j) in sec.paragraphs" :key="j">{{ p }}</text>
			</view>

			<text class="legal-page__footer">{{ doc.footer }}</text>
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import { getLegalDoc } from '@/common/legalDocs.js'

export default {
	components: { AppHeader },
	data() {
		return {
			doc: getLegalDoc('agreement')
		}
	},
	onLoad(query) {
		const type = (query && query.type) || 'agreement'
		this.doc = getLegalDoc(type)
	}
}
</script>

<style scoped>
.legal-page__body {
	padding: 12rpx 6rpx 60rpx;
}

.legal-page__updated {
	display: block;
	margin-bottom: 28rpx;
	color: #8a9690;
	font-size: 24rpx;
}

.legal-page__intro {
	display: block;
	margin-bottom: 40rpx;
	color: #3d4a44;
	font-size: 27rpx;
	line-height: 1.75;
}

.legal-page__section {
	margin-bottom: 36rpx;
}

.legal-page__heading {
	display: block;
	margin-bottom: 14rpx;
	color: #111a16;
	font-size: 29rpx;
	font-weight: 650;
}

.legal-page__para {
	display: block;
	margin-bottom: 12rpx;
	color: #3d4a44;
	font-size: 27rpx;
	line-height: 1.75;
}

.legal-page__footer {
	display: block;
	margin-top: 20rpx;
	color: #8a9690;
	font-size: 25rpx;
	line-height: 1.7;
}
</style>
