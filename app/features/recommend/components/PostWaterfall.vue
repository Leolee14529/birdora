<template>
	<view class="post-waterfall">
		<view class="post-waterfall__column">
			<PostCard v-for="post in leftPosts" :key="post.id" :post="post" @select="$emit('select', $event)" />
		</view>
		<view class="post-waterfall__column">
			<PostCard v-for="post in rightPosts" :key="post.id" :post="post" @select="$emit('select', $event)" />
		</view>
	</view>
</template>

<script>
import PostCard from './PostCard.vue'

export default {
	name: 'PostWaterfall',
	components: { PostCard },
	props: {
		posts: { type: Array, default: () => [] }
	},
	emits: ['select'],
	computed: {
		leftPosts() {
			return this.posts.filter((_, index) => index % 2 === 0)
		},
		rightPosts() {
			return this.posts.filter((_, index) => index % 2 === 1)
		}
	}
}
</script>

<style scoped>
.post-waterfall {
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
	gap: 18rpx;
	align-items: start;
}

.post-waterfall__column {
	display: flex;
	min-width: 0;
	flex-direction: column;
	gap: 18rpx;
}
</style>
