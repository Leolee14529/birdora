<template>
	<view class="info-panel">
		<template v-for="item in rows" :key="item.label">
			<picker
				v-if="isPicker(item)"
				class="picker-row"
				:mode="pickerMode(item)"
				:range="pickerRange(item)"
				:end="today"
				@change="onPickerChange(item, $event)"
			>
				<view class="info-row" hover-class="info-row--active">
					<text class="label">{{ item.label }}</text>
					<view class="value-wrap">
						<text class="value">{{ item.value }}</text>
						<view class="chevron"></view>
					</view>
				</view>
			</picker>
			<view
				v-else
				class="info-row"
				hover-class="info-row--active"
				@click="$emit('select', item)"
			>
				<text class="label">{{ item.label }}</text>
				<view class="value-wrap">
					<text class="value">{{ item.value }}</text>
					<view class="chevron"></view>
				</view>
			</view>
		</template>
	</view>
</template>

<script>
export default {
	name: 'InfoPanel',
	props: {
		rows: { type: Array, default: () => [] },
		today: { type: String, default: '' }
	},
	emits: ['select', 'change'],
	data() {
		return { genderOptions: ['未设置', '男', '女', '保密'] }
	},
	methods: {
		isPicker(item) {
			return ['gender', 'date', 'region'].includes(item.editor)
		},
		pickerMode(item) {
			if (item.editor === 'date') return 'date'
			if (item.editor === 'region') return 'region'
			return 'selector'
		},
		pickerRange(item) {
			return item.editor === 'gender' ? this.genderOptions : []
		},
		onPickerChange(item, event) {
			let value = event.detail.value
			if (item.editor === 'gender') value = this.genderOptions[Number(value)]
			if (item.editor === 'region' && Array.isArray(value)) value = value.join(' ')
			this.$emit('change', { item, value })
		}
	}
}
</script>

<style scoped>
.info-panel {
	width: 100%;
	overflow: hidden;
	border-radius: 18rpx;
	background: #ffffff;
	box-shadow: 0 12rpx 38rpx rgba(26, 35, 45, 0.07);
}

.picker-row {
	display: block;
}

.info-row {
	width: 100%;
	height: 112rpx;
	display: flex;
	align-items: center;
	box-sizing: border-box;
	padding: 0 28rpx 0 40rpx;
	color: inherit;
	text-align: left;
	background: #ffffff;
}

.info-row + .info-row {
	border-top: 1rpx solid #e8e8e8;
}

.picker-row .info-row,
.picker-row + .info-row {
	border-top: 1rpx solid #e8e8e8;
}

.info-row--active {
	background: #f8faf9;
}

.label {
	width: 132rpx;
	flex: none;
	color: #050505;
	font-size: 32rpx;
	font-weight: 700;
	line-height: 1;
}

.value-wrap {
	width: 336rpx;
	margin-left: auto;
	min-width: 0;
	display: grid;
	grid-template-columns: minmax(0, 1fr) 20rpx;
	align-items: center;
	gap: 18rpx;
}

.value {
	min-width: 0;
	overflow: hidden;
	color: #696969;
	font-size: 30rpx;
	line-height: 1.2;
	text-align: left;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.chevron {
	width: 20rpx;
	height: 20rpx;
	flex: none;
	border-top: 4rpx solid #777777;
	border-right: 4rpx solid #777777;
	transform: rotate(45deg);
}
</style>
