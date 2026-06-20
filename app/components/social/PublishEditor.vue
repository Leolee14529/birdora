<template>
	<view class="publish-editor">
		<textarea
			class="publish-editor__textarea"
			:value="modelValue"
			placeholder="分享你的观鸟记录或发现..."
			maxlength="500"
			@input="$emit('update:modelValue', $event.detail.value)"
		/>
		<FormErrorText :message="errorText" />
	</view>
</template>

<script>
import FormErrorText from '@/components/common/FormErrorText.vue'

export default {
	name: 'PublishEditor',
	 options: { virtualHost: true },
  components: { FormErrorText },
	props: {
		modelValue: { type: String, default: '' },
		errorText: { type: String, default: '' }
	},
	emits: ['update:modelValue']
}
</script>

<style scoped>
.publish-editor {
	display: flex;
	flex: 1;
	flex-direction: column;
	min-height: 0;
}

.publish-editor__textarea {
	box-sizing: border-box;
	width: 100%;
	flex: 1;
	min-height: 220rpx;
	padding: 36rpx 4rpx;
	color: #222a26;
	font-size: 30rpx;
	line-height: 1.7;
}
</style>
