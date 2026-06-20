<template>
	<view class="task-panel">
		<view class="task-panel__heading">
			<text>今日整理</text>
			<text class="task-panel__count">{{ undoneCount }} 项待处理</text>
		</view>
		<view v-for="task in tasks" :key="task.title" class="task-row" hover-class="task-row--pressed" @click="$emit('toggle', task)">
			<text class="task-row__check" :class="{ 'task-row__check--done': task.done }">{{ task.done ? '✓' : '' }}</text>
			<text class="task-row__title" :class="{ 'task-row__title--done': task.done }">{{ task.title }}</text>
		</view>
	</view>
</template>

<script>
export default {
	name: 'ReviewTaskPanel',
	emits: ['toggle'],
	props: {
		tasks: { type: Array, default: () => [] }
	},
	computed: {
		undoneCount() {
			return this.tasks.filter((task) => !task.done).length
		}
	}
}
</script>

<style scoped>
.task-panel {
	margin-top: 26rpx;
	padding: 28rpx;
	border-radius: 25rpx;
	background: #ffffff;
	box-shadow: 0 12rpx 32rpx rgba(34, 69, 55, 0.05);
}

.task-panel__heading {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 20rpx;
	font-size: 28rpx;
	font-weight: 700;
}

.task-panel__count {
	color: #7f9088;
	font-size: 20rpx;
	font-weight: 500;
}

.task-row {
	display: flex;
	min-height: 58rpx;
	align-items: center;
	gap: 16rpx;
	color: #22372f;
	font-size: 24rpx;
	border-radius: 14rpx;
	transition: background 120ms ease;
}

.task-row--pressed {
	background: #f1f5f2;
}

.task-row__check {
	display: flex;
	width: 32rpx;
	height: 32rpx;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border: 2rpx solid #cad5d0;
	border-radius: 50%;
	color: #ffffff;
	font-size: 20rpx;
}

.task-row__check--done {
	border-color: #2f7a58;
	background: #2f7a58;
}

.task-row__title--done {
	color: #9aa6a0;
	text-decoration: line-through;
}
</style>
