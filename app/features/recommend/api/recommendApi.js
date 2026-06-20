import { get } from '@/common/request.js'

export function fetchRecommendPostsFromApi({ page = 1, size = 20 } = {}) {
	return get('/posts/recommend', { page, size })
}

// Detail API is reserved for the future backend. The repository will fall back
// to the list/fallback data until this endpoint is available.
export function fetchPostDetailFromApi(id) {
	return get(`/posts/${id}`)
}
