<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import api, { errorMessage } from '@/api'

const store = useStore()
const router = useRouter()
const me = computed(() => store.state.me)
const form = reactive({ oldPassword: '', newPassword: '', again: '' })
const errors = ref({})
const problem = ref('')
const busy = ref(false)
async function submit () {
  const e = {}
  if (!form.oldPassword) e.oldPassword = 'Enter your current password'
  if (form.newPassword.length < 10) e.newPassword = 'Use at least 10 characters'
  else if (form.again !== form.newPassword) e.again = 'The two new passwords do not match'
  errors.value = e
  if (Object.keys(e).length) return
  busy.value = true
  problem.value = ''
  try {
    await api.changePassword({ oldPassword: form.oldPassword, newPassword: form.newPassword })
    store.commit('signOut')
    store.commit('toast', { text: 'Password changed. Sign in with the new one.' })
    router.push('/sign-in')
  } catch (err) { problem.value = errorMessage(err) } finally { busy.value = false }
}
</script>

<template>
  <div class="page">
    <header class="page-head"><h1>Your account</h1></header>
    <dl v-if="me" class="me"><div><dt>Name</dt><dd>{{ me.name }}</dd></div><div><dt>Username</dt><dd>{{ me.username }}</dd></div><div><dt>Email</dt><dd>{{ me.email || 'Not recorded' }}</dd></div><div><dt>Role</dt><dd class="cap">{{ me.role }}</dd></div></dl>
    <form novalidate @submit.prevent="submit">
      <h2>Change password</h2>
      <p class="muted">You will be signed out everywhere and asked to sign in again.</p>
      <v-alert v-if="problem" type="error" variant="tonal">{{ problem }}</v-alert>
      <input type="text" autocomplete="username" :value="me?.username" hidden>
      <div><label class="field-label" for="old">Current password</label><v-text-field id="old" v-model="form.oldPassword" type="password" autocomplete="current-password" :error-messages="errors.oldPassword" /></div>
      <div><label class="field-label" for="new">New password</label><v-text-field id="new" v-model="form.newPassword" type="password" autocomplete="new-password" hint="At least 10 characters" persistent-hint :error-messages="errors.newPassword" /></div>
      <div><label class="field-label" for="again">New password again</label><v-text-field id="again" v-model="form.again" type="password" autocomplete="new-password" :error-messages="errors.again" /></div>
      <div><v-btn type="submit" color="primary" :loading="busy">Change password</v-btn></div>
    </form>
  </div>
</template>

<style scoped>
.me { display: grid; gap: 8px; padding-bottom: 28px; border-bottom: 1px solid var(--line); }
.me > div { display: grid; grid-template-columns: 110px 1fr; }
dt { color: var(--muted); }
.cap { text-transform: capitalize; }
form { display: grid; gap: 16px; max-width: 420px; padding-top: 28px; }
</style>
