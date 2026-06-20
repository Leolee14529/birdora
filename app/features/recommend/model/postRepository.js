import { fetchPostDetailFromApi, fetchRecommendPostsFromApi } from '../api/recommendApi.js'
import { getFallbackPostViewModels, mapPostListToViewModels, mapPostToViewModel } from './post.mapper.js'

let cachedPosts = []

export async function fetchRecommendPosts(params = {}) {
	try {
		const data = await fetchRecommendPostsFromApi(params)
		const posts = mapPostListToViewModels(data)
		if (posts.length) {
			cachedPosts = posts
			return { posts, fromFallback: false, error: null }
		}
		throw new Error('推荐接口暂无内容')
	} catch (error) {
		// Fallback keeps the page usable when the future posts API is missing,
		// blocked by domain settings, or temporarily unavailable.
		const posts = getFallbackPostViewModels()
		cachedPosts = posts
		return { posts, fromFallback: true, error }
	}
}

export async function fetchPostDetail(id) {
	try {
		const data = await fetchPostDetailFromApi(id)
		return { post: mapPostToViewModel(data), fromFallback: false, error: null }
	} catch (error) {
		const posts = cachedPosts.length ? cachedPosts : getFallbackPostViewModels()
		return {
			post: posts.find((item) => item.id === String(id)) || posts[0] || null,
			fromFallback: true,
			error
		}
	}
}
