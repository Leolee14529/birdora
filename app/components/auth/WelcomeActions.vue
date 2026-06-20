<template>
	<view class="welcome-actions">
		<button class="primary-button" @click="$emit('login')">登录</button>
		<button class="secondary-button welcome-actions__register" @click="$emit('register')">注册</button>
		<AgreementRow :checked="checked" dark @toggle="$emit('toggle')" />
	</view>
</template>

<script>
import AgreementRow from '@/components/common/AgreementRow.vue'

export default {
	name: 'WelcomeActions',
	components: { AgreementRow },
	props: {
		checked: { type: Boolean, default: false }
	},
	emits: ['login', 'register', 'toggle']
}
</script>

<style scoped>
.welcome-actions {
	position: absolute;
	right: 50rpx;
	bottom: calc(58rpx + env(safe-area-inset-bottom));
	left: 50rpx;
	z-index: 2;
}

.welcome-actions__register {
	margin: 16rpx 0 32rpx;
	background: rgba(8, 25, 17, 0.32);
}
</style>
