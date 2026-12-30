<script setup>
import { mdiHistory } from '@mdi/js'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api, { errorMessage } from '@/api'
import ActivityList from '@/components/ActivityList.vue'
import EmptyState from '@/components/EmptyState.vue'

const LIMIT = 25
const route = useRoute()
const router = useRouter()
const page = computed({ get: () => Math.max(1, parseInt(route.query.page) || 1), set: (p) => router.push({ query: p > 1 ? { page: p } : {} }) })
const result = ref(null)
const error = ref('')
async function load () {
  error.value = ''
  try { result.value = await api.activity({ page: page.value, limit: LIMIT }) } catch (e) { error.value = errorMessage(e) }
}
watch(page, load, { immediate: true })
</script>

<template>
  <div class="page">
    <header class="page-head"><div><h1>Activity</h1><p class="muted">Every change to a record, and who made it</p></div></header>
    <v-alert v-if="error" type="error" variant="tonal">{{ error }} <v-btn size="small" variant="outlined" class="ml-3" @click="load">Try again</v-btn></v-alert>
    <v-skeleton-loader v-else-if="!result" type="list-item-two-line@6" />
    <template v-else>
      <div class="panel"><ActivityList v-if="result.items.length" :items="result.items" /><EmptyState v-else :icon="mdiHistory" title="No activity yet">Changes your team makes will be listed here.</EmptyState></div>
      <v-pagination v-if="result.total > LIMIT" v-model="page" :length="Math.ceil(result.total / LIMIT)" :total-visible="6" class="mt-4" />
    </template>
  </div>
</template>

<style scoped>.page { max-width: 960px; }</style>
