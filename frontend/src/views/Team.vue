<script setup>
import { mdiPlus } from '@mdi/js'
import { onMounted, reactive, ref } from 'vue'
import { useStore } from 'vuex'
import api, { errorMessage } from '@/api'
import { timeAgo } from '@/lib/dates'
import AppDialog from '@/components/AppDialog.vue'

const ROLES = [
  { value: 'admin', title: 'Admin', note: 'Everything, including this page' },
  { value: 'editor', title: 'Editor', note: 'Add and change student records' },
  { value: 'viewer', title: 'Viewer', note: 'Read only, without caste or health details' },
]
const store = useStore()
const team = ref(null)
const error = ref('')
async function load () {
  error.value = ''
  try { team.value = await api.team() } catch (e) { error.value = errorMessage(e) }
}
onMounted(load)

const adding = ref(false)
const editing = ref(null)
const busy = ref(false)
const problem = ref('')
const errors = ref({})
const form = reactive({ name: '', username: '', email: '', password: '', role: 'editor', isActive: true })
function startAdd () { Object.assign(form, { name: '', username: '', email: '', password: '', role: 'editor' }); problem.value = ''; errors.value = {}; editing.value = null; adding.value = true }
function startEdit (member) { Object.assign(form, { password: '', role: member.role, isActive: member.isActive }); problem.value = ''; errors.value = {}; editing.value = member; adding.value = true }

async function submit () {
  const e = {}
  if (!editing.value) {
    if (!form.name.trim()) e.name = 'Name is required'
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(form.username)) e.username = 'Use 3 to 50 letters, numbers, dots, dashes or underscores'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address'
  }
  if ((!editing.value || form.password) && form.password.length < 10) e.password = 'Use at least 10 characters'
  errors.value = e
  if (Object.keys(e).length) return
  busy.value = true
  problem.value = ''
  try {
    if (editing.value) await api.updateMember(editing.value.id, { role: form.role, isActive: form.isActive, ...(form.password ? { newPassword: form.password } : {}) })
    else await api.addMember({ name: form.name, username: form.username, email: form.email, password: form.password, role: form.role })
    store.commit('toast', { text: editing.value ? `${editing.value.name}’s account was updated` : `${form.name.trim()} can now sign in` })
    adding.value = false
    await load()
  } catch (err) { problem.value = errorMessage(err) } finally { busy.value = false }
}
</script>

<template>
  <div class="page">
    <header class="page-head"><div><h1>Team</h1><p class="muted">People who can sign in, and what each may do</p></div><v-btn color="primary" :prepend-icon="mdiPlus" @click="startAdd">Add person</v-btn></header>
    <v-alert v-if="error" type="error" variant="tonal">{{ error }} <v-btn size="small" variant="outlined" class="ml-3" @click="load">Try again</v-btn></v-alert>
    <v-skeleton-loader v-else-if="!team" type="list-item-two-line@3" />
    <ul v-else class="panel people">
      <li v-for="m in team" :key="m.id" :class="{ off: !m.isActive }">
        <div class="who"><p class="name">{{ m.name }}<span v-if="m.username === store.state.me?.username" class="muted"> (you)</span></p><p class="muted small">{{ m.username }}<template v-if="m.email">, {{ m.email }}</template></p></div>
        <span class="chip" :class="m.isActive ? 'good' : 'plain'">{{ m.isActive ? ROLES.find((r) => r.value === m.role)?.title : 'No access' }}</span>
        <span class="muted small seen">{{ m.lastSignIn ? `Signed in ${timeAgo(m.lastSignIn)}` : 'Has not signed in' }}</span>
        <v-btn size="small" variant="text" color="primary" :disabled="m.username === store.state.me?.username" :aria-label="`Change access for ${m.name}`" @click="startEdit(m)">Change access</v-btn>
      </li>
    </ul>

    <AppDialog v-model="adding" max-width="520" scrollable :persistent="busy" :aria-label="editing ? `Change access for ${editing.name}` : 'Add person'">
      <v-card>
        <form novalidate class="f" autocomplete="off" @submit.prevent="submit">
          <h2 class="dialog-title">{{ editing ? `Change access for ${editing.name}` : 'Add person' }}</h2>
          <div class="dialog-body fields">
            <v-alert v-if="problem" type="error" variant="tonal">{{ problem }}</v-alert>
            <template v-if="!editing">
              <div><label class="field-label" for="m-name">Full name</label><v-text-field id="m-name" v-model="form.name" :error-messages="errors.name" maxlength="255" /></div>
              <div><label class="field-label" for="m-username">Username</label><v-text-field id="m-username" v-model="form.username" :error-messages="errors.username" autocapitalize="none" autocomplete="off" /></div>
              <div><label class="field-label" for="m-email">Email</label><v-text-field id="m-email" v-model="form.email" type="email" :error-messages="errors.email" autocomplete="off" /></div>
            </template>
            <v-radio-group v-model="form.role" color="primary" hide-details><template #label><span class="field-label mb-0 role">Role</span></template>
              <v-radio v-for="r in ROLES" :key="r.value" :value="r.value"><template #label><span><strong>{{ r.title }}</strong> <span class="muted">{{ r.note }}</span></span></template></v-radio>
            </v-radio-group>
            <v-switch v-if="editing" v-model="form.isActive" color="primary" label="Can sign in" hide-details inset />
            <div><label class="field-label" for="m-password">{{ editing ? 'Set a new password' : 'First password' }}</label><v-text-field id="m-password" v-model="form.password" type="password" autocomplete="new-password" :error-messages="errors.password" :hint="editing ? 'Leave blank to keep the current one. Setting one signs them out.' : 'At least 10 characters. Ask them to change it after signing in.'" persistent-hint /></div>
          </div>
          <div class="dialog-actions"><v-btn variant="text" :disabled="busy" @click="adding = false">Cancel</v-btn><v-btn type="submit" color="primary" :loading="busy">{{ editing ? 'Save changes' : 'Add person' }}</v-btn></div>
        </form>
      </v-card>
    </AppDialog>
  </div>
</template>

<style scoped>
.page { max-width: 960px; }
.people li { display: flex; align-items: center; gap: 20px; padding: 14px 20px; flex-wrap: wrap; }
.people li + li { border-top: 1px solid #e8ece5; }
.who { flex: 1 1 220px; min-width: 0; overflow-wrap: anywhere; }
.name { font-weight: 600; }
.seen { flex: 0 0 180px; }
.f { display: flex; flex-direction: column; max-height: 90vh; }
.fields { display: grid; gap: 16px; overflow-y: auto; }
strong { font-weight: 600; }
@media (max-width: 700px) { .seen { flex-basis: auto; } }
</style>
