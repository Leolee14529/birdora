<template>
	<NavigationHeader :title="title" />
</template>

<script>
import NavigationHeader from '@/components/common/NavigationHeader.vue'

export default {
	name: 'DetailNav',
	components: { NavigationHeader },
	props: {
		title: { type: String, default: '' }
	}
}
</script>
