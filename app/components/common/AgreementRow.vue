<template>
	<view
		class="agreement"
		:class="{ dark }"
		aria-role="checkbox"
		:aria-checked="String(checked)"
		@click="$emit('toggle')"
	>
		<view class="agreement__box" :class="{ checked }">
			<text v-if="checked">✓</text>
		</view>
		<text>已阅读并同意</text>
		<text class="agreement__link" @click.stop="openDoc('agreement')">《用户使用协议》</text>
		<text class="agreement__link" @click.stop="openDoc('privacy')">《隐私政策》</text>
	</view>
</template>

<script>
export default {
	name: 'AgreementRow',
	props: {
		checked: { type: Boolean, default: false },
		dark: { type: Boolean, default: false }
	},
	emits: ['toggle'],
	methods: {
		// 点链接只跳转、不触发整行的勾选切换（@click.stop 阻止冒泡到外层 @click）
		openDoc(type) {
			uni.navigateTo({ url: '/pages/legal/document?type=' + type })
		}
	}
}
</script>

<style scoped>
.agreement {
	display: flex;
	min-height: 56rpx;
	align-items: center;
	justify-content: center;
	flex-wrap: wrap;
	color: #68736e;
	font-size: 22rpx;
	line-height: 1.5;
	text-align: center;
}

.agreement.dark {
	color: rgba(255, 255, 255, 0.68);
}

.agreement__box {
	display: flex;
	width: 34rpx;
	height: 34rpx;
	margin-right: 10rpx;
	flex: 0 0 auto;
	align-items: center;
	justify-content: center;
	border: 1rpx solid currentColor;
	border-radius: 7rpx;
	font-size: 22rpx;
}

.agreement__box.checked {
	border-color: #4e826a;
	background: #4e826a;
	color: #ffffff;
}

.agreement__link {
	margin-left: 7rpx;
	color: #3d7c61;
	white-space: nowrap;
}
</style>
