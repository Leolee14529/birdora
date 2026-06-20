<template>
	<view class="page-shell migration-page">
		<AppHeader title="迁徙地图" />
		<ComingSoon emoji="🗺️" />

		<!-- 原迁徙地图内容保留，开发完成后把 v-if 改回 true 即可复活 -->
		<view v-if="false">
			<MigrationHeroMap :summary="summary" :routes="routes" />
			<MigrationStats :insights="insights" />

			<view class="section-row">
				<text class="section-heading">活跃路线</text>
				<text class="section-row__hint">基于观测记录生成</text>
			</view>
			<MigrationRouteList :routes="routes" />
		</view>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import ComingSoon from '@/components/common/ComingSoon.vue'
import MigrationHeroMap from '@/components/map/MigrationHeroMap.vue'
import MigrationRouteList from '@/components/map/MigrationRouteList.vue'
import MigrationStats from '@/components/map/MigrationStats.vue'
import { migrationInsights, migrationRoutes, migrationSummary } from '@/common/migrationMap.js'

export default {
	components: { AppHeader, ComingSoon, MigrationHeroMap, MigrationRouteList, MigrationStats },
	data() {
		return {
			insights: migrationInsights,
			routes: migrationRoutes,
			summary: migrationSummary
		}
	}
}
</script>

<style scoped>
.section-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-top: 34rpx;
}

.section-row__hint {
	color: #7f8e87;
	font-size: 21rpx;
}
</style>
