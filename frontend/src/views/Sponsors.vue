<script setup>
import { mdiAccountHeartOutline, mdiMagnify } from '@mdi/js'
import { computed, ref } from 'vue'
import { useStore } from 'vuex'
import { useDisplay } from 'vuetify'
import api, { errorMessage } from '@/api'
import EmptyState from '@/components/EmptyState.vue'
import { formatAd } from '@/lib/dates'
import { duplicateSponsors, groupSponsors } from '@/lib/students'
import AppDialog from '@/components/AppDialog.vue'

const store = useStore()
const { width } = useDisplay()
const q = ref('')
const groups = computed(() => groupSponsors(store.state.students || []))
const rows = computed(() => groups.value.filter((g) => [g.name, g.email].join(' ').toLowerCase().includes((q.value || '').trim().toLowerCase())))
const duplicates = computed(() => duplicateSponsors(groups.value))
const showAll = ref(false)

const headers = computed(() => [
  { title: 'Sponsor', key: 'name', show: true },
  { title: 'Students', key: 'count', show: true },
  { title: 'Contact', key: 'email', show: width.value > 760 },
  { title: 'Next end date', key: 'nextEnd', show: width.value > 900 },
  { title: '', key: 'edit', sortable: false, show: store.getters.canEdit, align: 'end' },
].filter((h) => h.show))

const dialog = ref(false)
const chosen = ref([]) // group keys
const name = ref('')
const error = ref('')
const busy = ref(false)
function open (list) {
  chosen.value = list.map((g) => g.key)
  name.value = list[0].name
  error.value = ''
  dialog.value = true
}
const picked = computed(() => groups.value.filter((g) => chosen.value.includes(g.key)))
const affected = computed(() => picked.value.reduce((n, g) => n + g.count, 0))
const spellings = computed(() => picked.value.flatMap((g) => g.spellings.map((s) => s.trim())))
async function merge () {
  error.value = name.value.trim() ? '' : 'Enter the sponsor’s name'
  if (error.value) return
  busy.value = true
  try {
    const { students } = await api.mergeSponsors(picked.value.flatMap((g) => g.spellings), name.value.trim())
    await store.dispatch('loadStudents')
    dialog.value = false
    store.commit('toast', { text: students ? `${name.value.trim()} updated on ${students} ${students === 1 ? 'student' : 'students'}` : 'Nothing needed changing' })
  } catch (e) { error.value = errorMessage(e) } finally { busy.value = false }
}
</script>

<template>
  <div class="page">
    <header class="page-head"><div><h1>Sponsors</h1><p class="muted">Built from the sponsor named on each student’s record</p></div></header>
    <v-skeleton-loader v-if="!store.state.students" type="table-tbody" />
    <template v-else>
      <section v-if="duplicates.length && store.getters.canEdit" class="panel dup">
        <div class="panel-head"><div><h2>Possible duplicates</h2><p class="muted">These look like one sponsor written in different ways. Check before you merge.</p></div></div>
        <ul>
          <li v-for="d in showAll ? duplicates : duplicates.slice(0, 4)" :key="d.key"><span class="names"><template v-for="(s, i) in d.spellings" :key="s"><span v-if="i" class="muted"> / </span>{{ s.trim() }}</template></span><v-btn size="small" variant="outlined" color="primary" :aria-label="`Review ${d.spellings[0]}`" @click="open(d.groups)">Review</v-btn></li>
        </ul>
        <button v-if="duplicates.length > 4" type="button" class="link-btn more" @click="showAll = !showAll">{{ showAll ? 'Show fewer' : `Show all ${duplicates.length}` }}</button>
      </section>

      <v-text-field v-model="q" :prepend-inner-icon="mdiMagnify" placeholder="Sponsor name or email" aria-label="Search sponsors" clearable class="find" />
      <div v-if="rows.length" class="panel table">
        <v-data-table :headers="headers" :items="rows" item-value="key" :items-per-page="25" :items-per-page-options="[25, 50, 100]" items-per-page-text="Sponsors per page" :sort-by="[{ key: 'count', order: 'desc' }]">
          <template #item.name="{ item }"><router-link :to="{ path: '/students', query: { sponsor: item.key } }" class="name">{{ item.name }}</router-link></template>
          <template #item.email="{ item }"><span v-if="item.email || item.whatsapp" class="contact">{{ item.email || item.whatsapp }}</span><span v-else class="muted">Not recorded</span></template>
          <template #item.nextEnd="{ item }"><span v-if="item.nextEnd">{{ formatAd(item.nextEnd) }}</span><span v-else class="muted">Not recorded</span></template>
          <template #item.edit="{ item }"><v-btn size="small" variant="text" color="primary" :aria-label="`Rename or merge ${item.name}`" @click="open([item])">Rename or merge</v-btn></template>
        </v-data-table>
      </div>
      <div v-else class="panel"><EmptyState :icon="mdiAccountHeartOutline" :title="q ? 'No sponsors match' : 'No sponsors yet'">{{ q ? 'Try part of the name.' : 'Name a sponsor on a student’s record and they will appear here.' }}</EmptyState></div>
    </template>

    <AppDialog v-model="dialog" max-width="540" :persistent="busy" aria-label="Rename or merge sponsors">
      <v-card>
        <form novalidate @submit.prevent="merge">
          <h2 class="dialog-title">Rename or merge sponsors</h2>
          <div class="dialog-body fields">
            <div><label class="field-label" for="merge-from">Sponsors to combine</label><v-autocomplete id="merge-from" v-model="chosen" :items="groups" item-title="name" item-value="key" multiple chips closable-chips /></div>
            <div><label class="field-label" for="merge-name">Name to use for all of them</label><v-text-field id="merge-name" v-model="name" maxlength="255" :error-messages="error" /></div>
            <p v-if="spellings.length > 1"><span class="muted">Written on records as</span> {{ spellings.join(' / ') }}</p>
            <p>This changes the sponsor name on {{ affected }} {{ affected === 1 ? 'student' : 'students' }}. Each change is listed in Activity, but there is no single undo.</p>
          </div>
          <div class="dialog-actions"><v-btn variant="text" :disabled="busy" @click="dialog = false">Cancel</v-btn><v-btn type="submit" color="primary" :loading="busy" :disabled="!picked.length">{{ spellings.length > 1 ? 'Merge sponsors' : 'Rename sponsor' }}</v-btn></div>
        </form>
      </v-card>
    </AppDialog>
  </div>
</template>

<style scoped>
.dup { margin-bottom: 28px; background: #fffdf6; border-color: #ecd9a4; }
.dup li { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 10px 20px; border-top: 1px solid #f1e6c5; }
.dup li:first-child { border-top: 0; }
.panel-head { padding-block: 14px; }
.names { overflow-wrap: anywhere; }
.more { margin: 4px 20px 14px; }
.find { max-width: 380px; margin-bottom: 14px; }
.table { overflow: hidden; }
.name { font-weight: 600; color: var(--ink); text-decoration: none; }
.name:hover { text-decoration: underline; }
.contact { overflow-wrap: anywhere; }
.fields { display: grid; gap: 18px; }
</style>
