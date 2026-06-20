<template>
	<view class="page-shell publish-page">
		<AppHeader title="发布笔记" />
		<ComingSoon emoji="✍️" />

		<!-- 原发布表单保留，开发完成后把 v-if 改回 true 并删掉上方占位头即可复活 -->
		<template v-if="false">
			<AppHeader title="发布笔记" action="下一步" left @action="publish" />
			<view class="publish-page__card">
				<PublishEditor v-model="content" :error-text="errorText" />
				<PublishMediaGrid :images="images" @add="addImage" @remove="removeImage" />
				<PublishTagBar />
			</view>
			<PublishFooter :disabled="!content.trim()" :loading="publishing" @publish="publish" />
		</template>
	</view>
</template>

<script>
import AppHeader from '@/components/common/AppHeader.vue'
import ComingSoon from '@/components/common/ComingSoon.vue'
import PublishEditor from '@/components/social/PublishEditor.vue'
import PublishFooter from '@/components/social/PublishFooter.vue'
import PublishMediaGrid from '@/components/social/PublishMediaGrid.vue'
import PublishTagBar from '@/components/social/PublishTagBar.vue'

export default {
	components: { AppHeader, ComingSoon, PublishEditor, PublishFooter, PublishMediaGrid, PublishTagBar },
	data() {
		return {
			content: '',
			errorText: '',
			publishing: false,
			images: [
				'/static/birdora/bird-post.jpg',
				'/static/birdora/bulbul.jpg',
				'/static/birdora/kingfisher.jpg'
			]
		}
	},
	methods: {
		addImage() {
			uni.chooseImage({
				count: 9 - this.images.length,
				success: (res) => {
					this.images = this.images.concat(res.tempFilePaths)
				}
			})
		},
		removeImage(index) {
			this.images.splice(index, 1)
		},
		publish() {
			if (!this.content.trim()) {
				this.errorText = '请先填写观测内容'
				return
			}
			this.errorText = ''
			this.publishing = true
			setTimeout(() => {
				this.publishing = false
				uni.showToast({ title: '发布成功', icon: 'success' })
				setTimeout(() => uni.navigateBack(), 500)
			}, 600)
		}
	}
}
</script>

<style scoped>
.publish-page {
	display: flex;
	box-sizing: border-box;
	min-height: 100vh;
	flex-direction: column;
	padding-top: calc(var(--status-bar-height) + 160rpx);
	padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
	background: #f4f6f4;
}

.publish-page__card {
	display: flex;
	box-sizing: border-box;
	flex: 1;
	flex-direction: column;
	min-height: 0;
	margin-top: 28rpx;
	padding: 0 28rpx;
	border: 1rpx solid #eceeec;
	border-radius: 28rpx;
	background: #ffffff;
}
</style>
                          