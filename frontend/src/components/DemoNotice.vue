<script setup>
// Set VITE_DEMO=true only on the public demo.
const demo = import.meta.env.VITE_DEMO === 'true'
</script>

<template><p v-if="demo" class="demo"><strong>Demo.</strong> Every person here is invented. This is not SWAN’s live system, so never enter a real SWAN password or real records.</p></template>

<style scoped>
.demo { background: var(--marigold-wash); color: var(--amber-ink); padding: 8px 36px; }
strong { font-weight: 600; }
@media (max-width: 700px) { .demo { padding: 8px 16px; } }
</style>
