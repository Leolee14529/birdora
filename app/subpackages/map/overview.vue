<template>
	<view class="page-shell migration-page">
		<AppHeader title="迁徙地图" />
		<MapUnavailable />
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import MapUnavailable from '@/components/map/MapUnavailable.vue'

export default {
	components: { AppHeader, MapUnavailable }
}
</script>
