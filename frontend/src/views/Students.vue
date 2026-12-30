<script setup>
import { mdiAccountSearchOutline, mdiArchiveOutline, mdiClose, mdiDownload, mdiMagnify, mdiPlus } from '@mdi/js'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import { useStore } from 'vuex'
import api, { errorMessage } from '@/api'
import EmptyState from '@/components/EmptyState.vue'
import SponsorChip from '@/components/SponsorChip.vue'
import StudentAvatar from '@/components/StudentAvatar.vue'
import { today } from '@/lib/dates'
import { CHECKS, decorate, filterStudents, groupSponsors, LEVELS, toCsv, VIEWS } from '@/lib/students'

const store = useStore()
const route = useRoute()
const router = useRouter()
const { width } = useDisplay()

// Filters live in the address, so a filtered list can be bookmarked and Back works.
const KEYS = ['q', 'view', 'level', 'district', 'sponsor', 'sex', 'missing']
const filters = computed(() => Object.fromEntries(KEYS.map((k) => [k, String(route.query[k] || '')])))
const set = (patch) => {
  const query = { ...filters.value, ...patch }
  router.replace({ query: Object.fromEntries(Object.entries(query).filter(([, v]) => v)) })
}
const page = ref(1)
watch(filters, () => { page.value = 1 })

const archived = ref(null)
const archivedError = ref('')
const isArchive = computed(() => filters.value.view === 'archived')
async function loadArchived () {
  archivedError.value = ''
  try { archived.value = (await api.students(true)).map(decorate) } catch (e) { archivedError.value = errorMessage(e) }
}
watch(isArchive, (on) => { if (on) loadArchived() }, { immediate: true })

const source = computed(() => (isArchive.value ? archived.value : store.state.students))
const rows = computed(() => filterStudents(source.value || [], filters.value))
const views = computed(() => [
  ...VIEWS.map((v) => ({ ...v, count: store.state.students?.filter(v.test).length })).filter((v) => v.key !== 'ended' || v.count || filters.value.view === 'ended'),
  { key: 'archived', label: 'Archived' },
])
const districts = computed(() => [...new Set((source.value || []).map((s) => s.district))].sort())
const sponsorName = computed(() => groupSponsors(source.value || []).find((g) => g.key === filters.value.sponsor)?.name || filters.value.sponsor)
const active = computed(() => ['level', 'district', 'sex', 'missing', 'sponsor', 'q'].filter((k) => filters.value[k]))
const clear = () => set(Object.fromEntries(active.value.map((k) => [k, ''])))

const headers = computed(() => [
  { title: 'Student', key: 'name', show: true },
  { title: 'Grade', key: 'grade', show: width.value > 700, sortRaw: (a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || (parseInt(a.grade.match(/\d+/)) || 0) - (parseInt(b.grade.match(/\d+/)) || 0) },
  { title: 'School', key: 'school', show: width.value > 1060 },
  { title: 'Age', key: 'age', show: width.value > 900 },
  { title: 'Sponsor', key: 'sponsorFullName', show: width.value > 560 },
  { title: 'Record', key: 'missing', show: width.value > 820, sortRaw: (a, b) => b.missing.length - a.missing.length },
].filter((h) => h.show))

function exportCsv () {
  const col = (label, value) => ({ label, value: typeof value === 'function' ? value : (s) => s[value] })
  const csv = toCsv(rows.value, [
    col('ID', 'id'), col('Name', 'name'), col('Gender', 'sex'), col('Date of birth (AD)', 'birthDate'), col('Date of birth (BS)', 'birthDateBs'), col('Age', 'age'), col('School', 'school'), col('Grade', 'grade'),
    col('Permanent address', 'permanentAddress'), col('District', 'district'), col('Father', 'fatherName'), col('Mother', 'motherName'), col('Sponsor', 'sponsorFullName'), col('Sponsor email', 'sponsorEmail'),
    col('Sponsorship start', 'sponsorStartDate'), col('Sponsorship end', 'sponsorEndDate'), col('Sponsorship', (s) => s.sponsorship.label), col('Missing', (s) => CHECKS.filter((c) => s.missing.includes(c.key)).map((c) => c.label).join('; ')),
  ])
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: `swan-students-${today()}.csv` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  store.commit('toast', { text: `Exported ${rows.value.length} students` })
}
</script>

<template>
  <div class="page">
    <header class="page-head">
      <h1>Students</h1>
      <div class="d-flex ga-2">
        <v-btn variant="outlined" color="primary" :prepend-icon="mdiDownload" :disabled="!rows.length" @click="exportCsv">Export CSV</v-btn>
        <v-btn v-if="store.getters.canEdit" color="primary" to="/students/new" :prepend-icon="mdiPlus">Add student</v-btn>
      </div>
    </header>

    <div class="views" role="group" aria-label="Show">
      <button v-for="v in views" :key="v.key" type="button" :aria-pressed="(filters.view || 'all') === v.key" @click="set({ view: v.key === 'all' ? '' : v.key })">{{ v.label }} <span v-if="v.count != null" class="n">{{ v.count }}</span></button>
    </div>

    <div class="filters">
      <v-text-field :model-value="filters.q" :prepend-inner-icon="mdiMagnify" class="q" placeholder="Name, parent, school, address or sponsor" aria-label="Search this list" clearable @update:model-value="set({ q: $event || '' })" />
      <v-select :model-value="filters.level || null" :items="LEVELS" placeholder="Any level" aria-label="School level" clearable @update:model-value="set({ level: $event || '' })" />
      <v-select :model-value="filters.district || null" :items="districts" placeholder="Any district" aria-label="District" clearable @update:model-value="set({ district: $event || '' })" />
      <v-select :model-value="filters.sex || null" :items="['Female', 'Male', 'Other']" placeholder="Any gender" aria-label="Gender" clearable @update:model-value="set({ sex: $event || '' })" />
      <v-select :model-value="filters.missing || null" :items="CHECKS" item-title="label" item-value="key" placeholder="Missing item" aria-label="Missing from record" clearable @update:model-value="set({ missing: $event || '' })"><template #selection="{ item }">No {{ (item.title || item.label).toLowerCase() }}</template></v-select>
    </div>
    <p v-if="source" class="result" aria-live="polite">
      {{ rows.length }} {{ rows.length === 1 ? 'student' : 'students' }}
      <span v-if="filters.sponsor" class="chip good">Sponsor: {{ sponsorName }}<button type="button" class="x" aria-label="Remove sponsor filter" @click="set({ sponsor: '' })"><v-icon :icon="mdiClose" size="16" /></button></span>
      <button v-if="active.length" type="button" class="link-btn" @click="clear">Clear filters</button>
    </p>

    <v-alert v-if="isArchive && archivedError" type="error" variant="tonal">{{ archivedError }} <v-btn size="small" variant="outlined" class="ml-3" @click="loadArchived">Try again</v-btn></v-alert>
    <v-skeleton-loader v-else-if="!source" type="table-tbody" />
    <div v-else-if="rows.length" class="panel table">
      <v-data-table v-model:page="page" :headers="headers" :items="rows" item-value="id" :items-per-page="25" :items-per-page-options="[25, 50, 100]" items-per-page-text="Students per page" hover @click:row="(_, { item }) => router.push(`/students/${item.id}`)">
        <template #item.name="{ item }">
          <div class="who"><StudentAvatar :student="item" :size="42" /><div><router-link :to="`/students/${item.id}`" class="name" @click.stop>{{ item.name }}</router-link><p class="muted small">{{ item.fatherName || item.motherName ? `Child of ${item.fatherName || item.motherName}` : `Student ${item.id}` }}</p></div></div>
        </template>
        <template #item.age="{ item }">{{ item.age ?? '' }}<span v-if="item.age == null" class="muted">Unknown</span></template>
        <template #item.sponsorFullName="{ item }"><div class="sponsor"><span v-if="item.sponsorFullName.trim()">{{ item.sponsorFullName }}</span><SponsorChip v-if="item.sponsorship.key !== 'active'" :status="item.sponsorship" /></div></template>
        <template #item.missing="{ item }">
          <span class="record" :title="item.missing.length ? `Missing: ${CHECKS.filter((c) => item.missing.includes(c.key)).map((c) => c.label.toLowerCase()).join(', ')}` : 'Complete'">
            <span class="pips" aria-hidden="true"><i v-for="c in CHECKS" :key="c.key" :class="{ done: !item.missing.includes(c.key) }" /></span>{{ CHECKS.length - item.missing.length }} of {{ CHECKS.length }}
          </span>
        </template>
      </v-data-table>
    </div>
    <div v-else class="panel">
      <EmptyState v-if="isArchive && !active.length" :icon="mdiArchiveOutline" title="No archived students">Archive a student from their record when they leave the programme. Nothing is deleted.</EmptyState>
      <EmptyState v-else-if="active.length" :icon="mdiAccountSearchOutline" title="No students match">Try fewer filters, or <button type="button" class="link-btn" @click="clear">clear them all</button>.</EmptyState>
      <EmptyState v-else :icon="mdiAccountSearchOutline" title="No students here">Students will appear in this list when they fit it.</EmptyState>
    </div>
  </div>
</template>

<style scoped>
.views { display: flex; gap: 4px; border-bottom: 1px solid var(--line); margin-bottom: 18px; overflow-x: auto; }
.views button { background: none; border: 0; border-bottom: 3px solid transparent; font: inherit; font-weight: 500; color: var(--muted); padding: 8px 12px 7px; cursor: pointer; white-space: nowrap; }
.views button:hover { color: var(--ink); }
.views button:focus-visible { outline-offset: -3px; }
.views button[aria-pressed='true'] { color: var(--ink); border-color: var(--green); }
.n { color: var(--muted); font-weight: 400; margin-left: 2px; }
.filters { display: grid; grid-template-columns: 2fr repeat(4, 1fr); gap: 10px; }
.result { display: flex; align-items: center; gap: 12px; margin: 14px 0 10px; min-height: 28px; flex-wrap: wrap; }
.x { background: none; border: 0; cursor: pointer; color: inherit; display: inline-flex; padding: 2px; }
.table { overflow: hidden; }
.table :deep(tbody tr) { cursor: pointer; }
.who { display: flex; align-items: center; gap: 12px; padding: 9px 0; min-width: 190px; }
.name { font-weight: 600; color: var(--ink); text-decoration: none; }
.name:hover { text-decoration: underline; }
.sponsor { display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: center; }
.record { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.pips { display: inline-flex; gap: 2px; }
.pips i { width: 8px; height: 14px; border-radius: 2px; border: 1px solid #93a394; }
.pips i.done { background: var(--bar); border-color: var(--bar); }
@media (max-width: 1100px) { .filters { grid-template-columns: 1fr 1fr; } .q { grid-column: 1 / -1; } }
</style>
