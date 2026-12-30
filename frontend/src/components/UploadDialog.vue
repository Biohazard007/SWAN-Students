<script setup>
import { mdiTrayArrowUp } from '@mdi/js'
import { computed, ref, watch } from 'vue'
import { errorMessage } from '@/api'
import { adToBs, today } from '@/lib/dates'
import AppDialog from './AppDialog.vue'

/** One dialog for every kind of file. `details` picks the extra boxes; `save` does the request. */
const props = defineProps({
  modelValue: Boolean,
  title: { type: String, required: true },
  images: Boolean,
  details: { type: String, default: '' }, // 'report', 'caption' or none
  current: { type: Object, default: null }, // set when editing details, where no file is needed
  save: { type: Function, required: true },
})
const emit = defineEmits(['update:modelValue'])

const file = ref(null)
const year = ref('')
const semester = ref('')
const caption = ref('')
const errors = ref({})
const busy = ref(false)
const over = ref(false)
const TYPES = { images: ['jpg', 'jpeg', 'jfif', 'png', 'webp'], documents: ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'pdf', 'doc', 'docx'] }
const types = computed(() => (props.images ? TYPES.images : TYPES.documents))
const accept = computed(() => types.value.map((t) => `.${t}`).join(','))

watch(() => props.modelValue, (open) => {
  if (!open) return
  file.value = null
  errors.value = {}
  year.value = props.current?.year ?? adToBs(today()).slice(0, 4)
  semester.value = props.current?.semester || ''
  caption.value = props.current?.caption || ''
})

function choose (chosen) {
  const next = [chosen].flat()[0] || null
  errors.value = { ...errors.value, file: '' }
  file.value = next
  if (next) check()
}
function check () {
  if (props.current) return ''
  if (!file.value) return 'Choose a file'
  const bad = !types.value.includes(file.value.name.split('.').pop().toLowerCase())
    ? (props.images ? 'Use a JPG, PNG or WebP image' : 'Use a JPG, PNG, WebP, PDF or Word file')
    : file.value.size > 10 * 1024 * 1024 ? 'That file is over 10 MB. Choose a smaller one.' : ''
  if (bad) errors.value = { ...errors.value, file: bad }
  return bad
}
async function submit () {
  const next = { file: check() }
  if (props.details === 'report' && !/^\d{4}$/.test(year.value)) next.year = 'Enter four digits, such as 2081'
  errors.value = next
  if (next.file || next.year) return
  busy.value = true
  try {
    await props.save({ file: file.value, year: year.value, semester: semester.value.trim(), caption: caption.value.trim() })
    emit('update:modelValue', false)
  } catch (error) { errors.value = { form: errorMessage(error) } } finally { busy.value = false }
}
</script>

<template>
  <AppDialog :model-value="modelValue" max-width="500" :persistent="busy" :aria-label="title" @update:model-value="emit('update:modelValue', $event)">
    <v-card>
      <form novalidate @submit.prevent="submit">
        <h2 class="dialog-title">{{ title }}</h2>
        <div class="dialog-body fields">
          <v-alert v-if="errors.form" type="error" variant="tonal">{{ errors.form }}</v-alert>
          <div v-if="!current" class="drop" :class="{ over }" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="over = false; choose($event.dataTransfer.files[0])">
            <label class="field-label" for="upload-file">File</label>
            <v-file-input id="upload-file" :model-value="file" :accept="accept" :prepend-icon="null" :prepend-inner-icon="mdiTrayArrowUp" :error-messages="errors.file" :hint="`Choose or drop ${images ? 'an image' : 'an image, PDF or Word file'}, up to 10 MB`" persistent-hint persistent-placeholder placeholder="Choose a file" show-size @update:model-value="choose" />
          </div>
          <template v-if="details === 'report'">
            <div><label class="field-label" for="upload-year">School year in BS</label><v-text-field id="upload-year" v-model="year" inputmode="numeric" maxlength="4" :error-messages="errors.year" /></div>
            <div><label class="field-label" for="upload-term">Term</label><v-text-field id="upload-term" v-model="semester" maxlength="255" placeholder="For example Final" /></div>
          </template>
          <div v-if="details === 'caption'"><label class="field-label" for="upload-caption">Caption</label><v-text-field id="upload-caption" v-model="caption" maxlength="255" /></div>
        </div>
        <div class="dialog-actions">
          <v-btn variant="text" :disabled="busy" @click="emit('update:modelValue', false)">Cancel</v-btn>
          <v-btn type="submit" color="primary" :loading="busy">{{ current ? 'Save changes' : 'Upload' }}</v-btn>
        </div>
      </form>
    </v-card>
  </AppDialog>
</template>

<style scoped>
.fields { display: grid; gap: 16px; }
.drop.over { outline: 2px dashed var(--green); outline-offset: 8px; border-radius: 6px; }
</style>
