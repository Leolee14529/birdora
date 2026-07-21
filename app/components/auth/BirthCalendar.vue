<template>
	<view class="birth-calendar">
		<view class="birth-calendar__head">
			<view class="birth-calendar__nav" aria-role="button" aria-label="上个月" @tap="changeMonth(-1)">
				<image src="/static/birdora/icons/caret-left-white.svg" mode="aspectFit" />
			</view>
			<view class="birth-calendar__title">
				<text>{{ displayYear }} 年 {{ displayMonth }} 月</text>
				<image src="/static/birdora/icons/caret-down-light.svg" mode="aspectFit" aria-hidden="true" />
			</view>
			<view class="birth-calendar__nav birth-calendar__nav--next" aria-role="button" aria-label="下个月" @tap="changeMonth(1)">
				<image src="/static/birdora/icons/caret-left-white.svg" mode="aspectFit" />
			</view>
		</view>

		<view class="birth-calendar__week">
			<text v-for="day in weekLabels" :key="day">{{ day }}</text>
		</view>

		<view class="birth-calendar__grid">
			<view
				v-for="day in calendarDays"
				:key="day.key"
				class="birth-calendar__day"
				:class="{
					'birth-calendar__day--selected': day.date === selectedValue,
					'birth-calendar__day--dim': !day.currentMonth
				}"
				@tap="selectDate(day)"
			>
				{{ day.label }}
			</view>
		</view>
	</view>
</template>

<script>
function pad(value) {
	return String(value).padStart(2, '0')
}

function formatDate(date) {
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function parseDate(value) {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '')
	if (!match) return new Date()
	const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
	return formatDate(date) === value ? date : new Date()
}

export default {
	name: 'BirthCalendar',
	props: {
		modelValue: { type: String, default: '' },
		value: { type: String, default: '' }
	},
	emits: ['input', 'update:modelValue', 'change'],
	data() {
		const initialDate = parseDate(this.modelValue || this.value)
		return {
			displayYear: initialDate.getFullYear(),
			displayMonth: initialDate.getMonth() + 1,
			weekLabels: ['日', '一', '二', '三', '四', '五', '六']
		}
	},
	computed: {
		selectedValue() {
			return this.modelValue || this.value
		},
		calendarDays() {
			const firstDay = new Date(this.displayYear, this.displayMonth - 1, 1)
			const gridStartDay = 1 - firstDay.getDay()
			const days = []

			for (let index = 0; index < 42; index += 1) {
				const date = new Date(this.displayYear, this.displayMonth - 1, gridStartDay + index)
				const fullDate = formatDate(date)
				days.push({
					key: fullDate,
					date: fullDate,
					label: date.getDate(),
					currentMonth: date.getMonth() + 1 === this.displayMonth
				})
			}

			return days
		}
	},
	watch: {
		modelValue(nextValue) {
			this.syncDisplayMonth(nextValue)
		},
		value(nextValue) {
			this.syncDisplayMonth(nextValue)
		}
	},
	methods: {
		changeMonth(offset) {
			const nextMonth = new Date(this.displayYear, this.displayMonth - 1 + offset, 1)
			this.displayYear = nextMonth.getFullYear()
			this.displayMonth = nextMonth.getMonth() + 1
		},
		selectDate(day) {
			if (!day.currentMonth) {
				const nextDate = parseDate(day.date)
				this.displayYear = nextDate.getFullYear()
				this.displayMonth = nextDate.getMonth() + 1
			}
			this.$emit('input', day.date)
			this.$emit('update:modelValue', day.date)
			this.$emit('change', day.date)
		},
		syncDisplayMonth(value) {
			const nextDate = parseDate(value)
			this.displayYear = nextDate.getFullYear()
			this.displayMonth = nextDate.getMonth() + 1
		}
	}
}
</script>

<style scoped>
.birth-calendar {
	margin-top: 28rpx;
	padding: 22rpx;
	border-radius: 18rpx;
	background: rgba(255, 255, 255, 0.055);
}

.birth-calendar__head {
	display: flex;
	margin-bottom: 23rpx;
	align-items: center;
	justify-content: space-between;
	font-size: 25rpx;
	font-weight: 600;
}

.birth-calendar__nav {
	display: flex;
	width: 88rpx;
	height: 88rpx;
	align-items: center;
	justify-content: center;
	border-radius: 44rpx;
}

.birth-calendar__nav image {
	width: 26rpx;
	height: 26rpx;
}

.birth-calendar__nav--next image {
	transform: rotate(180deg);
}

.birth-calendar__title {
	display: flex;
	flex: 1;
	align-items: center;
	justify-content: center;
	text-align: center;
}

.birth-calendar__title image {
	width: 22rpx;
	height: 22rpx;
	margin-left: 8rpx;
}

.birth-calendar__week,
.birth-calendar__grid {
	display: grid;
	grid-template-columns: repeat(7, 1fr);
	align-items: center;
	text-align: center;
}

.birth-calendar__week {
	color: rgba(255, 255, 255, 0.42);
	font-size: 20rpx;
}

.birth-calendar__day {
	display: flex;
	height: 62rpx;
	align-items: center;
	justify-content: center;
	border-radius: 31rpx;
	color: rgba(255, 255, 255, 0.82);
	font-size: 22rpx;
}

.birth-calendar__day--selected {
	background: #4d9876;
	color: #ffffff;
	font-weight: 700;
}

.birth-calendar__day--dim {
	color: rgba(255, 255, 255, 0.18);
}
</style>
