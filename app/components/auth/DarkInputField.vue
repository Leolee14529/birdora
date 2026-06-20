<template>
	<view class="dark-input">
		<text v-if="icon" class="dark-input__icon">{{ icon }}</text>
		<input
			class="dark-input__field"
			:value="inputValue"
			:password="password"
			:placeholder="placeholder"
			placeholder-class="input-placeholder"
			@input="handleInput"
		/>
		<text v-if="toggleable" class="dark-input__eye" @click="$emit('toggle')">{{ visible ? '◉' : '◎' }}</text>
	</view>
</template>

<script>
export default {
	name: 'DarkInputField',
	props: {
		icon: { type: String, default: '' },
		password: { type: Boolean, default: false },
		placeholder: { type: String, default: '' },
		toggleable: { type: Boolean, default: false },
		modelValue: { type: String, default: '' },
		value: { type: String, default: '' },
		visible: { type: Boolean, default: false }
	},
	emits: ['input', 'toggle', 'update:modelValue'],
	computed: {
		inputValue() {
			return this.modelValue || this.value
		}
	},
	methods: {
		handleInput(event) {
			const value = event.detail.value
			this.$emit('input', value)
			this.$emit('update:modelValue', value)
		}
	}
}
</script>

<style scoped>
.dark-input {
	display: flex;
	height: 86rpx;
	margin-bottom: 22rpx;
	align-items: center;
	padding: 0 25rpx;
	border-radius: 16rpx;
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.03));
	backdrop-filter: blur(20px) saturate(140%);
	-webkit-backdrop-filter: blur(20px) saturate(140%);
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.14) inset;
	color: rgba(255, 255, 255, 0.5);
}

.dark-input__icon {
	width: 44rpx;
	color: #5f9278;
	font-size: 28rpx;
}

.dark-input__field {
	height: 86rpx;
	flex: 1;
	color: #ffffff;
	font-size: 25rpx;
}

.dark-input__eye {
	padding: 20rpx 0 20rpx 22rpx;
	color: rgba(255, 255, 255, 0.55);
}

.input-placeholder {
	color: rgba(255, 255, 255, 0.35);
}
</style>
