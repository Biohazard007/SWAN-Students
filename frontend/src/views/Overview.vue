<script setup>
import { mdiCheckCircleOutline, mdiChevronRight, mdiPlus } from '@mdi/js'
import { computed, onMounted, ref } from 'vue'
import { useStore } from 'vuex'
import api, { errorMessage } from '@/api'
import ActivityList from '@/components/ActivityList.vue'
import BarList from '@/components/BarList.vue'
import EmptyState from '@/components/EmptyState.vue'
import SponsorChip from '@/components/SponsorChip.vue'
import StudentAvatar from '@/components/StudentAvatar.vue'
import { adToBs, formatAd, formatBs, today } from '@/lib/dates'
import { CHECKS, countBy, duplicateSponsors, groupSponsors, LEVELS, UNKNOWN_DISTRICT } from '@/lib/students'

const store = useStore()
const students = computed(() => store.state.students || [])
const sponsors = computed(() => groupSponsors(students.value))
const bySponsorship = computed(() => countBy(students.value.map((s) => ({ key: s.sponsorship.key })), 'key'))
const n = (key) => bySponsorship.value.get(key) || 0

const figures = computed(() => [
  { value: students.value.length, label: 'students', to: '/students' },
  { value: students.value.length - n('none') - n('ended'), label: 'with a sponsor', to: '/students?view=sponsored' },
  { value: n('none'), label: 'without a sponsor', to: '/students?view=unsponsored' },
  { value: sponsors.value.length, label: 'sponsors', to: '/sponsors' },
])

const plural = (count, one, many) => (count === 1 ? one : many)
const attention = computed(() => {
  const missing = countBy(students.value.flatMap((s) => s.missing.map((key) => ({ key }))), 'key')
  const duplicates = duplicateSponsors(sponsors.value).length
  return [
    { count: n('ended'), text: plural(n('ended'), 'sponsorship has ended', 'sponsorships have ended'), to: '/students?view=ended' },
    { count: n('ending'), text: plural(n('ending'), 'sponsorship ends within 60 days', 'sponsorships end within 60 days'), to: '/students?view=ending' },
    { count: duplicates, text: plural(duplicates, 'sponsor may be recorded under two names', 'sponsors may be recorded under two names'), to: '/sponsors' },
    ...CHECKS.map((c) => ({ count: missing.get(c.key) || 0, text: `${plural(missing.get(c.key), 'student', 'students')} ${plural(missing.get(c.key), c.missing.replace('have', 'has'), c.missing)}`, to: `/students?missing=${c.key}` })),
  ].filter((a) => a.count)
})
const ending = computed(() => students.value.filter((s) => s.sponsorship.key === 'ending').sort((a, b) => a.sponsorEndDate.localeCompare(b.sponsorEndDate)).slice(0, 5))

const levels = computed(() => { const c = countBy(students.value, 'level'); return LEVELS.map((label) => ({ label, value: c.get(label) || 0, to: { path: '/students', query: { level: label } } })).filter((i) => i.value) })
const districts = computed(() => {
  const rows = [...countBy(students.value, 'district')].sort((a, b) => b[1] - a[1])
  const known = rows.filter(([d]) => d !== UNKNOWN_DISTRICT)
  return [...known.slice(0, 7), ...rows.filter(([d]) => d === UNKNOWN_DISTRICT)].map(([label, value]) => ({ label, value, to: { path: '/students', query: { district: label } } }))
})

const recent = ref(null)
const recentError = ref('')
onMounted(async () => {
  try { recent.value = (await api.activity({ limit: 6 })).items } catch (e) { recentError.value = errorMessage(e) }
})
</script>

<template>
  <div class="page">
    <header class="page-head">
      <div>
        <h1>Overview</h1>
        <p class="muted">{{ formatAd(today(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }}, {{ formatBs(adToBs(today())) }} BS</p>
      </div>
      <v-btn v-if="store.getters.canEdit" color="primary" to="/students/new" :prepend-icon="mdiPlus">Add student</v-btn>
    </header>

    <v-skeleton-loader v-if="!store.state.students" type="article, table" />
    <template v-else>
      <ul class="figures">
        <li v-for="f in figures" :key="f.label"><router-link :to="f.to"><span class="num">{{ f.value }}</span> <span>{{ f.label }}</span></router-link></li>
      </ul>

      <div class="cols">
        <div class="stack">
        <section class="panel">
          <div class="panel-head"><h2>Needs attention</h2></div>
          <ul v-if="attention.length" class="todo">
            <li v-for="a in attention" :key="a.text"><router-link :to="a.to"><span class="count">{{ a.count }}</span><span>{{ a.text }}</span><v-icon :icon="mdiChevronRight" size="20" class="muted" /></router-link></li>
          </ul>
          <EmptyState v-else :icon="mdiCheckCircleOutline" title="Every record is complete">Missing documents and ending sponsorships will show up here.</EmptyState>
        </section>
      <section class="panel">
        <div class="panel-head"><h2>Recent activity</h2><router-link to="/activity">See all activity</router-link></div>
        <p v-if="recentError" class="pa-5">{{ recentError }}</p>
        <ActivityList v-else-if="recent?.length" :items="recent" compact />
        <p v-else-if="recent" class="pa-5 muted">Changes your team makes will be listed here.</p>
        <v-skeleton-loader v-else type="list-item-two-line@3" />
      </section>
        </div>
        <div class="stack">
        <section class="panel">
          <div class="panel-head"><h2>Sponsorships ending soon</h2></div>
          <ul v-if="ending.length" class="ending">
            <li v-for="s in ending" :key="s.id"><router-link :to="`/students/${s.id}`"><StudentAvatar :student="s" :size="40" /><span class="who"><span class="name">{{ s.name }}</span><span class="muted small">{{ s.sponsorFullName }}</span></span><SponsorChip :status="s.sponsorship" /></router-link></li>
          </ul>
          <EmptyState v-else :icon="mdiCheckCircleOutline" title="Nothing ends in the next 60 days">Only students with a recorded end date can appear here.</EmptyState>
        </section>
        <section class="panel"><div class="panel-head"><h2>Students by school level</h2></div><BarList :items="levels" :total="students.length" /></section>
        <section class="panel"><div class="panel-head"><h2>Students by home district</h2></div><BarList :items="districts" :total="students.length" /></section>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.figures { display: grid; grid-template-columns: repeat(4, 1fr); border-block: 1px solid var(--line); margin-bottom: 28px; }
.figures li + li { border-left: 1px solid var(--line); }
.figures a { display: block; padding: 14px 20px 12px; color: inherit; text-decoration: none; height: 100%; }
.figures li:first-child a { padding-left: 4px; }
.figures a:hover { background: var(--side); }
.num { display: block; font-size: 2.25rem; font-weight: 600; line-height: 1.1; }
.cols { display: grid; grid-template-columns: 1.15fr 1fr; gap: 24px; align-items: start; }
.stack { display: grid; gap: 24px; min-width: 0; }
.todo a, .ending a { display: flex; align-items: center; gap: 14px; padding: 11px 16px 11px 20px; color: inherit; text-decoration: none; }
.todo a:hover, .ending a:hover { background: var(--side); }
.todo li + li, .ending li + li { border-top: 1px solid #e8ece5; }
.count { font-weight: 600; min-width: 34px; text-align: right; font-size: 1.125rem; }
.todo .v-icon { margin-left: auto; }
.who { display: grid; min-width: 0; margin-right: auto; }
.who > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.name { font-weight: 500; }
@media (max-width: 900px) { .cols { grid-template-columns: 1fr; } .figures { grid-template-columns: 1fr 1fr; } .figures li:nth-child(3) { border-left: 0; } .figures li:nth-child(n+3) { border-top: 1px solid var(--line); } .figures li:nth-child(3) a { padding-left: 4px; } }
</style>
