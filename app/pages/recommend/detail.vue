<template>
	<PostDetail :post-id="postId" />
</template>

<script>
import PostDetail from '@/features/recommend/pages/PostDetail.vue'

export default {
	components: { PostDetail },
	data() {
		return {
			postId: ''
		}
	},
	onLoad(query) {
		this.postId = decodeURIComponent((query && query.id) || '')
	}
}
</script>
