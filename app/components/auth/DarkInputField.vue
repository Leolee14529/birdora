<template>
	<view class="dark-input-group">
		<view class="dark-input" :class="{ 'dark-input--focused': focused, 'dark-input--error': error }">
			<image v-if="icon" class="dark-input__icon" :src="icon" mode="aspectFit" aria-hidden="true" />
			<input
				class="dark-input__field"
				:value="inputValue"
				:password="password"
				:placeholder="placeholder"
				placeholder-class="input-placeholder"
				@input="handleInput"
				@focus="handleFocus"
				@blur="handleBlur"
			/>
			<view
				v-if="toggleable"
				class="dark-input__eye"
				hover-class="dark-input__eye--pressed"
				aria-role="button"
				:aria-label="visible ? '隐藏密码' : '显示密码'"
				@click="$emit('toggle')"
			>
				<image :src="visible ? '/static/birdora/icons/eye-slash.svg' : '/static/birdora/icons/eye.svg'" mode="aspectFit" />
			</view>
		</view>
		<text v-if="error" class="dark-input__error" aria-role="alert">{{ error }}</text>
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
		visible: { type: Boolean, default: false },
		error: { type: String, default: '' }
	},
	emits: ['blur', 'focus', 'input', 'toggle', 'update:modelValue'],
	data() {
		return { focused: false }
	},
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
		},
		handleFocus(event) {
			this.focused = true
			this.$emit('focus', event)
		},
		handleBlur(event) {
			this.focused = false
			this.$emit('blur', event)
		}
	}
}
</script>

<style scoped>
.dark-input-group {
	margin-bottom: 22rpx;
}

.dark-input {
	display: flex;
	height: 86rpx;
	align-items: center;
	padding: 0 25rpx;
	border-radius: 16rpx;
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.03));
	backdrop-filter: blur(20px) saturate(140%);
	-webkit-backdrop-filter: blur(20px) saturate(140%);
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.14) inset;
	color: rgba(255, 255, 255, 0.5);
	transition: box-shadow 0.16s ease-out, background 0.16s ease-out;
}

.dark-input--focused {
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.05));
	box-shadow: 0 0 0 2rpx rgba(115, 190, 154, 0.78) inset, 0 0 0 5rpx rgba(81, 145, 114, 0.12);
}

.dark-input--error {
	box-shadow: 0 0 0 2rpx rgba(255, 142, 136, 0.88) inset;
}

.dark-input__icon {
	width: 32rpx;
	height: 32rpx;
	margin-right: 18rpx;
	flex: 0 0 32rpx;
}

.dark-input__field {
	height: 86rpx;
	flex: 1;
	color: #ffffff;
	font-size: 25rpx;
}

.dark-input__eye {
	display: flex;
	width: 88rpx;
	height: 86rpx;
	margin-right: -25rpx;
	align-items: center;
	justify-content: center;
}

.dark-input__eye image {
	width: 34rpx;
	height: 34rpx;
}

.dark-input__eye--pressed {
	opacity: 0.62;
}

.dark-input__error {
	display: block;
	margin: 10rpx 8rpx 0;
	color: #ffaaa4;
	font-size: 22rpx;
	line-height: 1.45;
}

.input-placeholder {
	color: rgba(255, 255, 255, 0.55);
}
</style>
