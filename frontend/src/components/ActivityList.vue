<script setup>
import { formatDateTime, timeAgo } from '@/lib/dates'
import { describe, fieldLabel } from '@/lib/activity'
defineProps({ items: { type: Array, required: true }, compact: Boolean })
const show = (value) => (value === '' || value == null ? 'blank' : value)
</script>

<template>
  <ol class="list">
    <li v-for="item in items" :key="item.id">
      <div class="line">
        <p><strong>{{ item.adminName }}</strong> {{ describe(item).verb }} <router-link v-if="item.studentId" :to="`/students/${item.studentId}`">{{ item.subject }}</router-link><template v-else-if="describe(item).subject">{{ item.subject }}</template> {{ describe(item).after }}</p>
        <time class="muted small" :datetime="item.createdAt" :title="formatDateTime(item.createdAt)">{{ timeAgo(item.createdAt) }}</time>
      </div>
      <ul v-if="!compact && item.changes?.length" class="changes small">
        <li v-for="c in item.changes" :key="c.field">
          <span class="muted">{{ fieldLabel(c.field) }}:</span>{{ ' ' }}
          <template v-if="!('from' in c) && !('to' in c)">changed</template>
          <template v-else-if="'from' in c && 'to' in c"><del>{{ show(c.from) }}</del> to {{ show(c.to) }}</template>
          <template v-else>{{ show(c.to ?? c.from) }}</template>
        </li>
      </ul>
    </li>
  </ol>
</template>

<style scoped>
.list { list-style: none; margin: 0; padding: 0; }
.list > li { padding: 12px 20px; border-bottom: 1px solid #e8ece5; }
.list > li:last-child { border-bottom: 0; }
.line { display: flex; justify-content: space-between; gap: 16px; }
.line p { overflow-wrap: anywhere; min-width: 0; }
time { white-space: nowrap; }
.changes { margin-top: 4px; display: grid; gap: 2px; overflow-wrap: anywhere; }
del { color: var(--muted); }
strong { font-weight: 600; }
</style>
