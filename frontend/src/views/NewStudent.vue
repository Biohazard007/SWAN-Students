<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import api, { errorMessage } from '@/api'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import SectionFields from '@/components/SectionFields.vue'
import { pickSection, SECTIONS, toPayload, validate } from '@/lib/fields'

const store = useStore()
const router = useRouter()
const model = reactive(Object.fromEntries(SECTIONS.map((s) => [s.key, pickSection(s)])))
const files = reactive({ photo: null, certificate: null })
const errors = ref({})
const failure = ref('')
const busy = ref(false)
const leaving = ref(null)
let saved = false

const dirty = () => !saved && (files.photo || files.certificate || Object.values(model).some((section) => Object.values(section).some(Boolean)))
onBeforeRouteLeave((to) => {
  if (!dirty() || !store.getters.signedIn) return true
  leaving.value = to
  return false
})
const warn = (event) => { if (dirty()) event.preventDefault() }
onMounted(() => window.addEventListener('beforeunload', warn))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warn))
function leave () { saved = true; router.push(leaving.value) }

async function submit () {
  failure.value = ''
  errors.value = Object.assign({}, ...SECTIONS.map((s) => validate(s, model[s.key])))
  const first = Object.keys(errors.value)[0]
  if (first) {
    await nextTick()
    document.getElementById(`f-${first}`)?.focus()
    return
  }
  busy.value = true
  try {
    const student = await api.createStudent(Object.assign({}, ...SECTIONS.map((s) => toPayload(s, model[s.key]))))
    saved = true
    const failed = []
    if (files.photo) await api.uploadProfilePhoto(student.id, files.photo).catch((e) => failed.push(`the photo (${errorMessage(e)})`))
    if (files.certificate) await api.uploadBirthCertificate(student.id, files.certificate).catch((e) => failed.push(`the birth certificate (${errorMessage(e)})`))
    store.commit('toast', failed.length ? { text: `${student.name} was added, but not ${failed.join(' or ')}`, error: true } : { text: `${student.name} was added` })
    store.dispatch('loadStudents').catch(() => {})
    router.push(`/students/${student.id}`)
  } catch (e) {
    failure.value = errorMessage(e)
  } finally { busy.value = false }
}
</script>

<template>
  <form class="page" novalidate @submit.prevent="submit">
    <header class="page-head"><div><h1>Add student</h1><p class="muted">Only the fields marked required are needed now. You can add the rest later.</p></div></header>
    <section v-for="s in SECTIONS" :key="s.key" class="section" :aria-labelledby="`s-${s.key}`">
      <div><h2 :id="`s-${s.key}`">{{ s.title }}</h2><p v-if="s.note" class="muted small mt-1">{{ s.note }}</p></div>
      <SectionFields v-model="model[s.key]" :section="s" v-model:errors="errors" />
    </section>
    <section class="section" aria-labelledby="s-files">
      <div><h2 id="s-files">Files</h2><p class="muted small mt-1">Report cards, photos and sponsorship documents go on the record once it is created.</p></div>
      <div class="form-grid">
        <div><label class="field-label" for="f-photo">Profile photo</label><v-file-input id="f-photo" v-model="files.photo" accept=".jpg,.jpeg,.jfif,.png,.webp" :prepend-icon="null" persistent-placeholder placeholder="Choose an image" /></div>
        <div><label class="field-label" for="f-certificate">Birth certificate</label><v-file-input id="f-certificate" v-model="files.certificate" accept=".jpg,.jpeg,.jfif,.png,.webp,.pdf,.doc,.docx" :prepend-icon="null" persistent-placeholder placeholder="Choose an image, PDF or Word file" /></div>
      </div>
    </section>
    <div class="foot">
      <p v-if="failure || Object.values(errors).some(Boolean)" class="problem" role="alert">{{ failure || 'Fix the marked fields, then add the student.' }}</p>
      <v-btn variant="text" to="/students" :disabled="busy">Cancel</v-btn>
      <v-btn type="submit" color="primary" :loading="busy">Add student</v-btn>
    </div>
    <ConfirmDialog :model-value="!!leaving" title="Leave without adding this student?" action="Leave" danger @update:model-value="leaving = null" @confirm="leave">What you typed will be lost.</ConfirmDialog>
  </form>
</template>

<style scoped>
.section { display: grid; grid-template-columns: 240px minmax(0, 680px); gap: 32px; padding: 28px 0; border-top: 1px solid var(--line); }
.foot { position: sticky; bottom: 0; display: flex; justify-content: flex-end; align-items: center; gap: 8px; background: #fff; border-top: 1px solid var(--line); padding: 14px 0; z-index: 2; }
.problem { color: var(--brick); font-weight: 500; margin-right: auto; }
@media (max-width: 900px) { .section { grid-template-columns: 1fr; gap: 16px; } }
</style>
