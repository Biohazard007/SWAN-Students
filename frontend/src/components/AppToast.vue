<script setup>
import { mdiAlertCircle, mdiCheckCircle, mdiClose } from '@mdi/js'
import { onBeforeUnmount, watch } from 'vue'
import { useStore } from 'vuex'

// Not v-snackbar: while one is showing, Vuetify swallows the browser's Back button.
const store = useStore()
let timer
watch(() => store.state.toast, (toast) => {
  clearTimeout(timer)
  if (toast.show) timer = setTimeout(() => store.commit('hideToast'), toast.error ? 8000 : 4000)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="spot" role="status">
    <div v-if="store.state.toast.show" class="toast" :class="{ error: store.state.toast.error }">
      <v-icon :icon="store.state.toast.error ? mdiAlertCircle : mdiCheckCircle" size="20" />
      <span>{{ store.state.toast.text }}</span>
      <v-btn :icon="mdiClose" size="32" variant="text" aria-label="Close message" @click="store.commit('hideToast')" />
    </div>
  </div>
</template>

<style scoped>
.spot { position: fixed; right: 20px; bottom: 20px; left: 20px; z-index: 3000; display: flex; justify-content: flex-end; pointer-events: none; }
.toast { display: flex; align-items: center; gap: 10px; max-width: 460px; padding: 10px 10px 10px 16px; border-radius: 6px; background: var(--green-dark); color: #fff; font-weight: 500; pointer-events: auto; box-shadow: 0 6px 20px rgb(14 62 26 / .28); overflow-wrap: anywhere; }
.toast.error { background: var(--brick); }
</style>
