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
	display: inline-flex;
	max-width: 100%;
	padding: 6rpx 14rpx;
	overflow: hidden;
	border-radius: 999rpx;
	background: rgba(55, 112, 86, 0.1);
	color: #39745b;
	font-size: 22rpx;
	font-weight: 650;
	line-height: 1.25;
	text-overflow: ellipsis;
	white-space: nowrap;
}
</style>
