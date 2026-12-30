<script setup>
import { mdiDotsVertical, mdiFileDocumentOutline, mdiFilePdfBox, mdiImageOffOutline } from '@mdi/js'
import { reactive, ref } from 'vue'
import { useStore } from 'vuex'
import api, { errorMessage } from '@/api'
import SecureImage from './SecureImage.vue'
import AppDialog from './AppDialog.vue'

/** files: [{ id, path, title, subtitle }]; actions: [{ label, run(file) }] */
const props = defineProps({ files: { type: Array, required: true }, actions: { type: Array, default: () => [] } })
const store = useStore()
const broken = reactive({})
const viewing = ref(null)

const extension = (file) => file.path.split('.').pop().toLowerCase()
const isImage = (file) => ['jpg', 'jpeg', 'jfif', 'png', 'webp'].includes(extension(file))

async function open (file) {
  if (isImage(file) && !broken[file.path]) { viewing.value = file; return }
  // Opened before the request, because browsers block windows opened after a wait.
  const tab = extension(file) === 'pdf' ? window.open('', '_blank') : null
  try {
    const url = URL.createObjectURL(await api.file(file.path))
    if (tab) tab.location = url
    else Object.assign(document.createElement('a'), { href: url, download: `${file.title}.${extension(file)}` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch (error) {
    tab?.close()
    store.commit('toast', { text: error.response?.status === 404 ? 'This file is missing from the server.' : errorMessage(error), error: true })
  }
}
</script>

<template>
  <ul class="grid">
    <li v-for="file in props.files" :key="file.id" class="tile">
      <button type="button" class="thumb" :aria-label="`Open ${file.title}`" @click="open(file)">
        <SecureImage v-if="isImage(file) && !broken[file.path]" :path="file.path" @failed="broken[file.path] = true" />
        <span v-else class="kind"><v-icon :icon="broken[file.path] ? mdiImageOffOutline : extension(file) === 'pdf' ? mdiFilePdfBox : mdiFileDocumentOutline" size="40" /><span>{{ broken[file.path] ? 'File missing' : extension(file).toUpperCase() }}</span></span>
      </button>
      <div class="info">
        <div class="text"><p class="name">{{ file.title }}</p><p class="muted small">{{ file.subtitle }}</p></div>
        <v-menu v-if="actions.length" location="bottom end">
          <template #activator="{ props: menu }"><v-btn v-bind="menu" :icon="mdiDotsVertical" variant="text" size="36" :aria-label="`Actions for ${file.title}`" /></template>
          <v-list><v-list-item v-for="a in actions" :key="a.label" :title="a.label" @click="a.run(file)" /></v-list>
        </v-menu>
      </div>
    </li>
  </ul>
  <AppDialog :model-value="!!viewing" max-width="900" :aria-label="viewing?.title" @update:model-value="viewing = null">
    <v-card v-if="viewing"><SecureImage :path="viewing.path" :alt="viewing.title" class="full" /><div class="dialog-actions"><span class="mr-auto align-self-center">{{ viewing.title }}</span><v-btn variant="text" @click="viewing = null">Close</v-btn></div></v-card>
  </AppDialog>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; padding: 20px; }
.tile { border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.thumb { display: grid; place-items: center; width: 100%; height: 150px; background: #f4f6f2; border: 0; cursor: pointer; color: var(--muted); font: inherit; overflow: hidden; }
.thumb:focus-visible { outline-offset: -3px; }
.thumb img { width: 100%; height: 150px; object-fit: cover; }
.kind { display: grid; justify-items: center; gap: 4px; }
.info { display: flex; align-items: center; justify-content: space-between; padding: 8px 4px 8px 12px; min-height: 60px; }
.text { min-width: 0; }
.name { font-weight: 500; overflow-wrap: anywhere; line-height: 1.3; }
.full { display: block; width: 100%; max-height: 72vh; object-fit: contain; background: #f4f6f2; }
</style>
