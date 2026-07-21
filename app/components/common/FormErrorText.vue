<template>
	<text v-if="message" class="form-error" :class="{ 'form-error--dark': dark }" aria-role="alert">{{ message }}</text>
</template>

<script>
export default {
	name: 'FormErrorText',
	props: {
		dark: { type: Boolean, default: false },
		message: { type: String, default: '' }
	}
}
</script>

<style scoped>
.form-error {
	display: block;
	min-height: 34rpx;
	margin: 16rpx 0 22rpx;
	color: #d94b3e;
	font-size: 22rpx;
	line-height: 1.5;
}

.form-error--dark {
	color: #ffb1a8;
}
</style>
