<template>
	<view class="page-shell records-page">
		<AppHeader title="观测记录" action="⌗" />
		<RecordTabs :tabs="tabs" :active-tab="activeTab" @change="onTabChange" />
		<RecordGroup v-for="group in groups" :key="group.title" :group="group" />
		<view v-if="!loading && groups.length === 0" class="records-page__empty">
			<text>暂无观测记录</text>
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import RecordGroup from '@/components/social/RecordGroup.vue'
import RecordTabs from '@/components/social/RecordTabs.vue'
import { fetchRecordGroups } from '@/common/records.js'

export default {
	components: { AppHeader, RecordGroup, RecordTabs },
	data() {
		return {
			activeTab: '全部',
			tabs: ['全部', '已识别', '未识别', '收藏'],
			groups: [],
			loading: false
		}
	},
	onShow() {
		this.loadRecords()
	},
	methods: {
		onTabChange(tab) {
			this.activeTab = tab
			this.loadRecords()
		},
		// 拉观测记录；后端不可用时清空列表（走空态），不报错
		async loadRecords() {
			this.loading = true
			try {
				this.groups = await fetchRecordGroups(this.activeTab)
			} catch (e) {
				this.groups = []
			} finally {
				this.loading = false
			}
		}
	}
}
</script>

<style scoped>
.records-page__empty {
	margin-top: 120rpx;
	text-align: center;
	color: #8a9690;
	font-size: 28rpx;
}
</style>
