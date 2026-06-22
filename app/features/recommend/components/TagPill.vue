<template>
	<text v-if="label" class="tag-pill">{{ label }}</text>
</template>

<script>
export default {
	name: 'TagPill',
	props: {
		label: { type: String, default: '' }
	}
}
</script>

<style scoped>
.tag-pill {
	display: inline-block;
	box-sizing: border-box;
	min-width: 0;
	max-width: 100%;
	padding: 6rpx 14rpx;
	overflow: hidden;
	border-radius: 999rpx;
	background: rgba(232, 244, 238, 0.88);
	color: #39745b;
	font-size: 22rpx;
	font-weight: 650;
	line-height: 1.35;
	text-overflow: ellipsis;
	vertical-align: middle;
	white-space: nowrap;
}
</style>
