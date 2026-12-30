<script setup>
import { computed } from 'vue'
/** items: [{ label, value, to }]. Every bar carries its number, so no axis or tooltip is needed to read it. */
const props = defineProps({ items: { type: Array, required: true }, total: { type: Number, required: true } })
const max = computed(() => Math.max(1, ...props.items.map((i) => i.value)))
</script>

<template>
  <ul class="bars">
    <li v-for="item in items" :key="item.label">
      <router-link :to="item.to" class="row" :title="`${item.value} of ${total} students, ${Math.round((item.value / total) * 100) || 0}%`">
        <span class="label">{{ item.label }}</span>
        <span class="track"><span class="bar" :style="{ width: `${(item.value / max) * 100}%` }" /><span class="value">{{ item.value }}</span></span>
      </router-link>
    </li>
  </ul>
</template>

<style scoped>
.bars { padding: 12px 8px 14px; }
.row { display: grid; grid-template-columns: 132px 1fr; align-items: center; gap: 12px; padding: 5px 12px; border-radius: 6px; color: inherit; text-decoration: none; }
.row:hover { background: var(--side); }
.row:hover .bar { background: var(--green-dark); }
.track { display: flex; align-items: center; gap: 8px; padding-right: 40px; }
.bar { height: 16px; min-width: 2px; background: var(--bar); border-radius: 0 4px 4px 0; flex: none; }
.value { font-weight: 500; }
@media (max-width: 480px) { .row { grid-template-columns: 112px 1fr; } }
</style>
