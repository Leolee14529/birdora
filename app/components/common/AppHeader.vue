<template>
	<NavigationHeader :title="title" :action="action" :back="back" :dark="dark" :left="left" @action="$emit('action')" />
</template>

<script>
import NavigationHeader from '@/components/common/NavigationHeader.vue'

export default {
	name: 'AppHeader',
	components: { NavigationHeader },
	props: {
		title: { type: String, default: '' },
		action: { type: String, default: '' },
		back: { type: Boolean, default: true },
		dark: { type: Boolean, default: false },
		left: { type: Boolean, default: false }
	},
	emits: ['action']
}
</script>
