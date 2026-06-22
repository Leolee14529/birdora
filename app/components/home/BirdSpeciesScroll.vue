<template>
	<scroll-view class="bird-scroll" scroll-x :show-scrollbar="false">
		<view class="bird-list">
			<BirdSpeciesCard
				v-for="(bird, index) in birds"
				:key="bird.id || bird.name || index"
				:bird="bird"
			/>
		</view>
	</scroll-view>
</template>

<script>
import BirdSpeciesCard from '@/components/home/BirdSpeciesCard.vue'

export default {
	name: 'BirdSpeciesScroll',
	components: { BirdSpeciesCard },
	props: {
		birds: { type: Array, default: () => [] }
	}
}
</script>

<style scoped>
.bird-scroll {
	width: 100%;
	white-space: nowrap;
}

.bird-list {
	display: flex;
	padding: 10rpx 6rpx 36rpx;
	gap: 22rpx;
}
</style>
