<script setup>
import { mdiEye, mdiEyeOff } from '@mdi/js'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import api, { errorMessage } from '@/api'
import DemoNotice from '@/components/DemoNotice.vue'

const store = useStore()
const router = useRouter()
const route = useRoute()
const username = ref('')
const password = ref('')
const visible = ref(false)
const busy = ref(false)
const error = ref('')

async function submit () {
  error.value = username.value.trim() && password.value ? '' : 'Enter your username and password'
  if (error.value) return
  busy.value = true
  try {
    store.commit('signIn', await api.signIn({ username: username.value.trim(), password: password.value }))
    const next = String(route.query.next || '')
    router.push(next.startsWith('/') && !next.startsWith('//') ? next : '/')
  } catch (e) { error.value = errorMessage(e) } finally { busy.value = false }
}
</script>

<template>
  <v-main class="signin">
    <DemoNotice />
    <div class="split">
      <section class="left">
        <form novalidate @submit.prevent="submit">
          <img src="/logo.png" alt="SWAN, Social Welfare Association of Nepal" width="222" height="80">
          <h1>Sign in to student records</h1>
          <v-alert v-if="error" type="error" variant="tonal" role="alert">{{ error }}</v-alert>
          <div><label class="field-label" for="username">Username</label><v-text-field id="username" v-model="username" density="default" autocomplete="username" autocapitalize="none" autofocus /></div>
          <div>
            <label class="field-label" for="password">Password</label>
            <v-text-field id="password" v-model="password" density="default" :type="visible ? 'text' : 'password'" autocomplete="current-password">
              <template #append-inner><v-btn :icon="visible ? mdiEyeOff : mdiEye" size="32" variant="text" :aria-label="visible ? 'Hide password' : 'Show password'" @click="visible = !visible" /></template>
            </v-text-field>
          </div>
          <v-btn type="submit" color="primary" size="large" height="48" block :loading="busy">Sign in</v-btn>
          <p class="muted small">Forgot your password? Ask a SWAN admin to reset it for you.</p>
        </form>
      </section>
      <div class="cloth weave" aria-hidden="true" />
    </div>
  </v-main>
</template>

<style scoped>
.split { display: grid; grid-template-columns: minmax(420px, 1fr) 1fr; min-height: 100vh; }
.left { display: grid; place-items: center; padding: 32px 24px; }
form { width: 100%; max-width: 380px; display: grid; gap: 20px; }
h1 { margin: 20px 0 4px; }
.cloth { background-size: 144px; }
@media (max-width: 900px) { .split { grid-template-columns: 1fr; grid-template-rows: 1fr 72px; } .cloth { background-size: 48px; } }
</style>
