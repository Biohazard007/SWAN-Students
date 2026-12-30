<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import api from '@/api'

// Files need the sign-in token, so a plain <img src> cannot load them.
const props = defineProps({ path: { type: String, required: true }, alt: { type: String, default: '' } })
const emit = defineEmits(['failed'])
const url = ref('')
const release = () => { if (url.value) URL.revokeObjectURL(url.value); url.value = '' }

let current = ''
watch(() => props.path, async (path) => {
  release()
  current = path
  try {
    const blob = await api.file(path)
    if (current === path) url.value = URL.createObjectURL(blob)
  } catch { if (current === path) emit('failed') }
}, { immediate: true })
onBeforeUnmount(() => { current = ''; release() })
</script>

<template><img v-if="url" :src="url" :alt="alt" @error="emit('failed')"></template>
