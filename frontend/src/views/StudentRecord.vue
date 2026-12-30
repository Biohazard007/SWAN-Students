<script setup>
import { mdiArchiveOutline, mdiArrowLeft, mdiCamera, mdiCheckCircle, mdiCircleOutline, mdiDotsHorizontal, mdiEyeOutline, mdiFileDocumentOutline, mdiImageOutline, mdiPencilOutline, mdiPlus, mdiRestore } from '@mdi/js'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import api, { errorMessage } from '@/api'
import ActivityList from '@/components/ActivityList.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import EmptyState from '@/components/EmptyState.vue'
import FileGrid from '@/components/FileGrid.vue'
import SectionFields from '@/components/SectionFields.vue'
import SponsorChip from '@/components/SponsorChip.vue'
import StudentAvatar from '@/components/StudentAvatar.vue'
import UploadDialog from '@/components/UploadDialog.vue'
import { age, formatAd, formatBs, formatDateTime } from '@/lib/dates'
import { pickSection, SECTIONS, toPayload, validate } from '@/lib/fields'
import { CHECKS, sponsorKey, sponsorship } from '@/lib/students'
import AppDialog from '@/components/AppDialog.vue'

const store = useStore()
const route = useRoute()
const router = useRouter()
const id = route.params.id
const student = ref(null)
const problem = ref('')
const canEdit = computed(() => store.getters.canEdit && student.value && !student.value.isDeleted)

async function load () {
  problem.value = ''
  try {
    student.value = await api.student(id)
    document.title = `${student.value.name.trim()} | SWAN Nepal`
  } catch (e) { problem.value = e.response?.status === 404 ? 'There is no student with this number.' : errorMessage(e) }
}
/** After any change: refresh this record, its history if open, and the lists behind it. */
async function refresh (text) {
  store.commit('toast', { text })
  history.value = null
  await load()
  if (tab.value === 'activity') loadHistory()
  store.dispatch('loadStudents').catch(() => {})
}
onMounted(load)

const TABS = [['profile', 'Profile'], ['sponsorship', 'Sponsorship'], ['reports', 'Report cards'], ['photos', 'Photos'], ['activity', 'Activity']]
const tab = computed({ get: () => (TABS.some(([key]) => key === route.query.tab) ? route.query.tab : 'profile'), set: (value) => router.replace({ query: value === 'profile' ? {} : { tab: value } }) })
const counts = computed(() => ({ reports: student.value?.reportCards.length, photos: student.value?.gallery.length }))

const profileSections = SECTIONS.filter((s) => s.key !== 'sponsor')
const sponsorSection = SECTIONS.find((s) => s.key === 'sponsor')
const healthShown = ref(false)
function rows (section) {
  const s = student.value
  return section.fields.flatMap((f) => {
    if (f.type === 'birth') return [{ label: 'Date of birth', value: [s.birthDate && formatAd(s.birthDate, { day: 'numeric', month: 'long', year: 'numeric' }), s.birthDateBs && `${formatBs(s.birthDateBs)} BS`].filter(Boolean).join(', ') }]
    if (f.private && s.restricted) return [{ label: f.label, value: '', hidden: 'Not shown to viewers' }]
    if (f.type === 'date') return [{ label: f.label, value: formatAd(s[f.key]) }]
    if (f.key === 'sponsorAmount') return [{ label: f.label, value: s.sponsorAmount ? s.sponsorAmount.toLocaleString('en-GB') : '' }]
    return [{ label: f.label, value: s[f.key] === 0 && f.key === 'noOfSiblings' ? '0' : s[f.key] }]
  })
}

const status = computed(() => sponsorship(student.value))
const checks = computed(() => CHECKS.map((c) => ({ ...c, ok: c.done(student.value) })))
const fix = { birth: () => edit(SECTIONS[0]), photo: () => openUpload('profile'), certificate: () => openUpload('certificate'), report: () => openUpload('report'), agreement: () => openUpload('agreement') }

// Editing one section
const editing = ref(null)
const draft = ref({})
const errors = ref({})
const saveError = ref('')
const saving = ref(false)
function edit (section) {
  draft.value = pickSection(section, student.value)
  errors.value = {}
  saveError.value = ''
  editing.value = section
}
async function save () {
  errors.value = validate(editing.value, draft.value)
  const first = Object.keys(errors.value)[0]
  if (first) { await nextTick(); document.getElementById(`f-${first}`)?.focus(); return }
  saving.value = true
  saveError.value = ''
  try {
    const before = toPayload(editing.value, pickSection(editing.value, student.value))
    // Only what changed, so two people editing different fields do not undo each other.
    const changed = Object.fromEntries(Object.entries(toPayload(editing.value, draft.value)).filter(([key, value]) => value !== before[key]))
    if (Object.keys(changed).length) {
      await api.updateStudent(id, changed)
      editing.value = null
      await refresh('Changes saved')
    } else editing.value = null
  } catch (e) { saveError.value = errorMessage(e) } finally { saving.value = false }
}

// Files
const upload = reactive({ open: false, title: '', images: false, details: '', current: null, save: async () => {} })
function openUpload (kind) {
  const add = {
    profile: { title: student.value.profilePic ? 'Change profile photo' : 'Add profile photo', images: true, details: '', done: 'Profile photo saved', save: ({ file }) => api.uploadProfilePhoto(id, file) },
    certificate: { title: student.value.birthCertificate ? 'Replace birth certificate' : 'Add birth certificate', images: false, details: '', done: 'Birth certificate saved', save: ({ file }) => api.uploadBirthCertificate(id, file) },
    report: { title: 'Add report card', images: false, details: 'report', done: 'Report card added', save: ({ file, year, semester }) => api.addReportCard({ studentId: id, year, semester, file }) },
    agreement: { title: 'Add sponsorship document', images: false, details: 'caption', done: 'Document added', save: ({ file, caption }) => api.addAgreement({ studentId: id, caption, file }) },
    photo: { title: 'Add photo', images: true, details: 'caption', done: 'Photo added', save: ({ file, caption }) => api.addPhoto({ studentId: id, caption, file }) },
  }[kind]
  show({ ...add, current: null })
}
function show ({ done, save: request, ...options }) {
  Object.assign(upload, options, { open: true, save: async (values) => { await request(values); refresh(done) } })
}
const removing = ref(null)
const working = ref(false)
async function confirmRemove () {
  working.value = true
  try { await removing.value.run(); const { done } = removing.value; removing.value = null; await refresh(done) } catch (e) { removing.value = null; store.commit('toast', { text: errorMessage(e), error: true }) } finally { working.value = false }
}

const date = (value) => `Added ${formatDateTime(value).split(',')[0]}`
const reportFiles = computed(() => student.value.reportCards.map((r) => ({ id: r.id, path: `/report-cards/image/${r.fileName}`, title: [r.year || 'Year not recorded', r.semester].filter(Boolean).join(', '), subtitle: date(r.uploadDate), current: r })))
const photoFiles = computed(() => student.value.gallery.map((p) => ({ id: p.id, path: `/photos/image/${p.fileName}`, title: p.caption || 'Photo', subtitle: date(p.uploadedDate), current: p })))
const agreementFiles = computed(() => student.value.sponsors.map((p) => ({ id: p.id, path: `/sponsor/image/${p.fileName}`, title: p.caption || 'Sponsorship document', subtitle: date(p.uploadedDate), current: p })))
const certificateFile = computed(() => (student.value.birthCertificate ? [{ id: 1, path: `/students/birth-certificate/${student.value.birthCertificate}`, title: 'Birth certificate', subtitle: '' }] : []))
const actions = computed(() => (!canEdit.value ? { report: [], photo: [], agreement: [], certificate: [] } : {
  report: [
    { label: 'Edit year and term', run: (f) => show({ title: 'Edit report card', details: 'report', images: false, current: f.current, done: 'Report card updated', save: ({ year, semester }) => api.editReportCard(f.id, { year, semester }) }) },
    { label: 'Replace file', run: (f) => show({ title: 'Replace report card file', details: '', images: false, current: null, done: 'Report card file replaced', save: ({ file }) => api.replaceReportCard(f.id, file) }) },
    { label: 'Remove', run: (f) => { removing.value = { title: 'Remove this report card?', run: () => api.removeReportCard(f.id), done: 'Report card removed' } } },
  ],
  photo: [
    { label: 'Edit caption', run: (f) => show({ title: 'Edit caption', details: 'caption', images: true, current: f.current, done: 'Caption saved', save: ({ caption }) => api.captionPhoto(f.id, caption) }) },
    { label: 'Remove', run: (f) => { removing.value = { title: 'Remove this photo?', run: () => api.removePhoto(f.id), done: 'Photo removed' } } },
  ],
  agreement: [
    { label: 'Edit caption', run: (f) => show({ title: 'Edit caption', details: 'caption', images: false, current: f.current, done: 'Caption saved', save: ({ caption }) => api.captionAgreement(f.id, caption) }) },
    { label: 'Remove', run: (f) => { removing.value = { title: 'Remove this document?', run: () => api.removeAgreement(f.id), done: 'Document removed' } } },
  ],
  certificate: [{ label: 'Replace file', run: () => openUpload('certificate') }],
}))

// Archive and restore
const archiving = ref(false)
async function setArchived (archived) {
  working.value = true
  try {
    await (archived ? api.archiveStudent(id) : api.restoreStudent(id))
    archiving.value = false
    await refresh(archived ? `${student.value.name.trim()} was archived` : `${student.value.name.trim()} was restored`)
  } catch (e) { archiving.value = false; store.commit('toast', { text: errorMessage(e), error: true }) } finally { working.value = false }
}

// History
const history = ref(null)
const historyError = ref('')
async function loadHistory () {
  historyError.value = ''
  try { history.value = (await api.activity({ studentId: id, limit: 100 })).items } catch (e) { historyError.value = errorMessage(e) }
}
watch(tab, (value) => { if (value === 'activity' && !history.value) loadHistory() }, { immediate: true })
</script>

<template>
  <div class="page">
    <router-link to="/students" class="back"><v-icon :icon="mdiArrowLeft" size="18" /> All students</router-link>
    <v-alert v-if="problem" type="error" variant="tonal">{{ problem }} <v-btn size="small" variant="outlined" class="ml-3" @click="load">Try again</v-btn></v-alert>
    <v-skeleton-loader v-else-if="!student" type="article, list-item-two-line@4" />
    <div v-else class="record">
      <aside>
        <div class="card">
          <div class="strip weave" />
          <div class="face">
            <StudentAvatar :key="student.profilePic" :student="student" :size="104" />
            <v-btn v-if="canEdit" :icon="mdiCamera" size="34" class="cam" color="secondary" :aria-label="student.profilePic ? 'Change profile photo' : 'Add profile photo'" @click="openUpload('profile')" />
          </div>
          <h1>{{ student.name }}</h1>
          <p class="muted">Student {{ student.id }}</p>
          <p v-if="student.isDeleted" class="chip plain mt-2"><v-icon :icon="mdiArchiveOutline" size="16" />Archived</p>
          <SponsorChip v-else :status="status" class="mt-2" />
          <dl class="facts">
            <div><dt>Age</dt><dd>{{ age(student.birthDate) ?? 'Unknown' }}</dd></div>
            <div v-if="student.birthDate"><dt>Born</dt><dd>{{ formatAd(student.birthDate) }}<br><span class="muted">{{ formatBs(student.birthDateBs) }} BS</span></dd></div>
            <div><dt>Grade</dt><dd>{{ student.grade }}</dd></div>
            <div><dt>School</dt><dd>{{ student.school }}</dd></div>
            <div><dt>Home</dt><dd>{{ student.permanentAddress }}</dd></div>
          </dl>
        </div>
        <section class="checks">
          <h2>Record checklist</h2>
          <ul>
            <li v-for="c in checks" :key="c.key" :class="{ ok: c.ok }">
              <v-icon :icon="c.ok ? mdiCheckCircle : mdiCircleOutline" size="20" /><span>{{ c.label }}<span class="d-sr-only">{{ c.ok ? ', done' : ', missing' }}</span></span>
              <button v-if="!c.ok && canEdit" type="button" class="link-btn" :aria-label="`Add ${c.label.toLowerCase()}`" @click="fix[c.key]">Add</button>
            </li>
          </ul>
        </section>
      </aside>

      <div class="main">
        <v-alert v-if="student.isDeleted" type="info" color="#45534a" variant="tonal" :icon="mdiArchiveOutline" class="mb-5">This record is archived and cannot be changed.<v-btn v-if="store.getters.canEdit" size="small" variant="outlined" class="ml-3" :prepend-icon="mdiRestore" :loading="working" @click="setArchived(false)">Restore</v-btn></v-alert>
        <div class="tabbar">
          <v-tabs v-model="tab" color="primary" show-arrows><v-tab v-for="[key, label] in TABS" :key="key" :value="key">{{ label }}<span v-if="counts[key]" class="muted ml-1">{{ counts[key] }}</span></v-tab></v-tabs>
          <v-menu v-if="canEdit" location="bottom end"><template #activator="{ props }"><v-btn v-bind="props" :icon="mdiDotsHorizontal" variant="text" aria-label="More actions" /></template><v-list><v-list-item :prepend-icon="mdiArchiveOutline" title="Archive student" @click="archiving = true" /></v-list></v-menu>
        </div>

        <v-window v-model="tab" :touch="false" :transition="false" :reverse-transition="false">
          <v-window-item value="profile">
            <section v-for="s in profileSections" :key="s.key" class="block">
              <div class="block-head"><h2>{{ s.title }}</h2><v-btn v-if="canEdit" size="small" variant="text" color="primary" :prepend-icon="mdiPencilOutline" :aria-label="`Edit ${s.title.toLowerCase()} details`" @click="edit(s)">Edit</v-btn></div>
              <p v-if="s.key === 'health' && !student.restricted && !healthShown"><v-btn size="small" variant="outlined" color="primary" :prepend-icon="mdiEyeOutline" @click="healthShown = true">Show health details</v-btn></p>
              <dl v-else class="pairs"><div v-for="r in rows(s)" :key="r.label"><dt>{{ r.label }}</dt><dd><span v-if="r.value !== '' && r.value != null">{{ r.value }}</span><span v-else class="muted">{{ r.hidden || 'Not recorded' }}</span></dd></div></dl>
            </section>
            <section class="block"><div class="block-head"><h2>Birth certificate</h2><v-btn v-if="canEdit && !certificateFile.length" size="small" variant="text" color="primary" :prepend-icon="mdiPlus" @click="openUpload('certificate')">Add</v-btn></div>
              <FileGrid v-if="certificateFile.length" :files="certificateFile" :actions="actions.certificate" class="flush" /><p v-else class="muted">Not uploaded</p>
            </section>
          </v-window-item>

          <v-window-item value="sponsorship">
            <section class="block">
              <div class="block-head"><h2>Sponsor</h2><v-btn v-if="canEdit" size="small" variant="text" color="primary" :prepend-icon="mdiPencilOutline" aria-label="Edit sponsorship details" @click="edit(sponsorSection)">Edit</v-btn></div>
              <dl class="pairs"><div v-for="r in rows(sponsorSection)" :key="r.label"><dt>{{ r.label }}</dt><dd><span v-if="r.value">{{ r.value }}</span><span v-else class="muted">Not recorded</span></dd></div></dl>
              <p v-if="sponsorKey(student.sponsorFullName)" class="mt-4"><router-link :to="{ path: '/students', query: { sponsor: sponsorKey(student.sponsorFullName) } }">See all students with this sponsor</router-link></p>
            </section>
            <section class="block"><div class="block-head"><h2>Documents</h2><v-btn v-if="canEdit" size="small" variant="text" color="primary" :prepend-icon="mdiPlus" @click="openUpload('agreement')">Add document</v-btn></div>
              <FileGrid v-if="agreementFiles.length" :files="agreementFiles" :actions="actions.agreement" class="flush" /><p v-else class="muted">Upload the signed agreement or letters from the sponsor.</p>
            </section>
          </v-window-item>

          <v-window-item value="reports">
            <section class="block"><div class="block-head"><h2>Report cards</h2><v-btn v-if="canEdit" size="small" variant="text" color="primary" :prepend-icon="mdiPlus" @click="openUpload('report')">Add report card</v-btn></div>
              <FileGrid v-if="reportFiles.length" :files="reportFiles" :actions="actions.report" class="flush" /><EmptyState v-else :icon="mdiFileDocumentOutline" title="No report cards yet">Add one each school year so sponsors can follow progress.</EmptyState>
            </section>
          </v-window-item>

          <v-window-item value="photos">
            <section class="block"><div class="block-head"><h2>Photos</h2><v-btn v-if="canEdit" size="small" variant="text" color="primary" :prepend-icon="mdiPlus" @click="openUpload('photo')">Add photo</v-btn></div>
              <FileGrid v-if="photoFiles.length" :files="photoFiles" :actions="actions.photo" class="flush" /><EmptyState v-else :icon="mdiImageOutline" title="No photos yet">Photos from visits and school events go here.</EmptyState>
            </section>
          </v-window-item>

          <v-window-item value="activity">
            <section class="block"><div class="block-head"><h2>Changes to this record</h2></div>
              <p v-if="historyError">{{ historyError }}</p><v-skeleton-loader v-else-if="!history" type="list-item-two-line@3" /><ActivityList v-else-if="history.length" :items="history" class="hist" /><p v-else class="muted">Nothing has been changed since activity tracking began.</p>
            </section>
          </v-window-item>
        </v-window>
      </div>
    </div>

    <AppDialog :model-value="!!editing" max-width="640" scrollable :persistent="saving" :aria-label="editing && `Edit ${editing.title.toLowerCase()} details`" @update:model-value="editing = null">
      <v-card v-if="editing">
        <form novalidate class="editor" @submit.prevent="save">
          <h2 class="dialog-title">Edit {{ editing.title.toLowerCase() }} details</h2>
          <div class="dialog-body scroll"><p v-if="editing.note" class="muted mb-4">{{ editing.note }}</p><v-alert v-if="saveError" type="error" variant="tonal" class="mb-4">{{ saveError }}</v-alert><SectionFields v-model="draft" :section="editing" v-model:errors="errors" /></div>
          <div class="dialog-actions"><v-btn variant="text" :disabled="saving" @click="editing = null">Cancel</v-btn><v-btn type="submit" color="primary" :loading="saving">Save changes</v-btn></div>
        </form>
      </v-card>
    </AppDialog>
    <UploadDialog v-model="upload.open" :title="upload.title" :images="upload.images" :details="upload.details" :current="upload.current" :save="upload.save" />
    <ConfirmDialog :model-value="!!removing" :title="removing?.title || ''" action="Remove" danger :busy="working" @update:model-value="removing = null" @confirm="confirmRemove">It will no longer show on this record.</ConfirmDialog>
    <ConfirmDialog v-model="archiving" :title="`Archive ${student?.name}?`" action="Archive" danger :busy="working" @confirm="setArchived(true)">The record and its files are kept, and you can restore it at any time from the Archived list.</ConfirmDialog>
  </div>
</template>

<style scoped>
.back { display: inline-flex; align-items: center; gap: 4px; margin-bottom: 16px; text-decoration: none; }
.back:hover { text-decoration: underline; }
.record { display: grid; grid-template-columns: 288px minmax(0, 1fr); gap: 40px; align-items: start; }
.card { border: 1px solid var(--line); border-radius: 8px; overflow: hidden; padding: 0 20px 18px; }
.strip { height: 72px; margin: 0 -20px; }
.face { position: relative; width: 112px; margin: -44px 0 12px; border: 4px solid #fff; border-radius: 10px; background: #fff; }
.cam { position: absolute; right: -14px; bottom: -8px; border: 2px solid #fff; }
.card h1 { font-size: 1.5rem; overflow-wrap: anywhere; }
.facts { margin-top: 16px; display: grid; gap: 10px; }
.facts > div { display: grid; grid-template-columns: 62px 1fr; gap: 8px; }
.facts dd { overflow-wrap: anywhere; }
dt { color: var(--muted); }
.checks { margin-top: 24px; padding: 0 4px; }
.checks h2 { font-size: 1.0625rem; margin-bottom: 8px; }
.checks li { display: flex; gap: 10px; align-items: center; padding: 5px 0; color: var(--muted); }
.checks li.ok { color: var(--ink); }
.checks li.ok .v-icon { color: var(--green); }
.checks .link-btn { margin-left: auto; padding: 0 4px; }
.tabbar { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--line); }
.tabbar .v-tabs { min-width: 0; }
.main { min-width: 0; }
.block { padding: 22px 0; border-bottom: 1px solid var(--line); }
.block:last-child { border-bottom: 0; }
.block-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; min-height: 32px; }
.pairs { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 32px; }
.pairs dd { overflow-wrap: anywhere; }
.flush { padding: 0 !important; }
.hist :deep(> li) { padding-inline: 0; }
.editor { display: flex; flex-direction: column; min-height: 0; max-height: 90vh; }
.scroll { overflow-y: auto; }
@media (max-width: 960px) { .record { grid-template-columns: 1fr; gap: 24px; } }
@media (max-width: 600px) { .pairs { grid-template-columns: 1fr; } }
</style>
