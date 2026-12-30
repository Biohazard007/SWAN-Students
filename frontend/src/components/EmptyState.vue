<script setup>
defineProps({ icon: { type: String, required: true }, title: { type: String, required: true } })
</script>

<template>
  <div class="empty"><v-icon :icon="icon" size="32" class="muted" /><p class="title">{{ title }}</p><div class="muted"><slot /></div></div>
</template>

<style scoped>
.empty { padding: 48px 24px; text-align: center; display: grid; justify-items: center; gap: 6px; }
.title { font-weight: 600; font-size: 1.125rem; }
</style>
