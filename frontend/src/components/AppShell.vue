<script setup>
import { mdiAccountGroupOutline, mdiAccountHeartOutline, mdiAccountCircleOutline, mdiHistory, mdiLogout, mdiMagnify, mdiMenu, mdiSchoolOutline, mdiViewDashboardOutline } from '@mdi/js'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import { useStore } from 'vuex'
import { errorMessage } from '@/api'
import { filterStudents } from '@/lib/students'
import DemoNotice from './DemoNotice.vue'
import StudentAvatar from './StudentAvatar.vue'

const store = useStore()
const router = useRouter()
const { mdAndDown } = useDisplay()
const drawer = ref(!mdAndDown.value)
const loadError = ref('')

const nav = computed(() => [
  { to: '/', label: 'Overview', icon: mdiViewDashboardOutline, exact: true },
  { to: '/students', label: 'Students', icon: mdiSchoolOutline },
  { to: '/sponsors', label: 'Sponsors', icon: mdiAccountHeartOutline },
  { to: '/activity', label: 'Activity', icon: mdiHistory },
  ...(store.getters.isAdmin ? [{ to: '/team', label: 'Team', icon: mdiAccountGroupOutline }] : []),
])

async function load () {
  loadError.value = ''
  try { await store.dispatch('loadStudents') } catch (error) { loadError.value = errorMessage(error) }
}

const searchBox = ref(null)
const query = ref('')
const found = computed(() => (query.value?.trim() ? filterStudents(store.state.students || [], { q: query.value }).slice(0, 8) : []))
function open (student) {
  if (!student) return
  query.value = ''
  searchBox.value?.blur()
  router.push(`/students/${student.id}`)
}
const shortcut = navigator.platform?.startsWith('Mac') ? '⌘K' : 'Ctrl K'
function onKey (event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    searchBox.value?.focus()
  }
}
onMounted(() => { load(); window.addEventListener('keydown', onKey) })
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

function signOut () {
  store.commit('signOut')
  router.push('/sign-in')
}
</script>

<template>
  <a href="#main" class="skip" @click.prevent="$refs.main.focus()">Skip to content</a>
  <v-navigation-drawer v-model="drawer" :permanent="!mdAndDown" :temporary="mdAndDown" width="236" color="#f1f5ee" class="side">
    <router-link to="/" class="brand"><img src="/logo.png" alt="SWAN Nepal, go to overview" width="172" height="62"></router-link>
    <nav aria-label="Main">
      <router-link v-for="item in nav" :key="item.to" v-slot="{ href, navigate, isActive, isExactActive }" :to="item.to" custom>
        <a :href="href" class="nav-item" :class="{ on: item.exact ? isExactActive : isActive || $route.path.startsWith(item.to) }" :aria-current="(item.exact ? isExactActive : $route.path.startsWith(item.to)) ? 'page' : undefined" @click="navigate">
          <v-icon :icon="item.icon" size="22" />{{ item.label }}
        </a>
      </router-link>
    </nav>
  </v-navigation-drawer>

  <v-app-bar flat height="64" class="bar">
    <v-btn v-if="mdAndDown" :icon="mdiMenu" variant="text" aria-label="Open menu" @click="drawer = !drawer" />
    <v-autocomplete
      ref="searchBox" v-model:search="query" :model-value="null" :items="found" item-title="name" item-value="id" return-object no-filter hide-no-data auto-select-first
      :prepend-inner-icon="mdiMagnify" menu-icon="" class="search" placeholder="Find a student" aria-label="Find a student by name, parent, school or sponsor" @update:model-value="open"
    >
      <template #append-inner><kbd class="d-none d-md-inline">{{ shortcut }}</kbd></template>
      <template #item="{ props, item }">
        <v-list-item v-bind="props" :title="(item.raw || item).name" :subtitle="[(item.raw || item).fatherName && `Child of ${(item.raw || item).fatherName}`, (item.raw || item).school].filter(Boolean).join(', ')">
          <template #prepend><StudentAvatar :student="item.raw || item" :size="34" class="mr-3" /></template>
        </v-list-item>
      </template>
    </v-autocomplete>
    <v-spacer />
    <v-menu location="bottom end">
      <template #activator="{ props }">
        <v-btn v-bind="props" variant="text" class="mr-2" :prepend-icon="mdiAccountCircleOutline" :aria-label="`${store.state.me?.name || ''}, account menu`"><span class="d-none d-sm-inline">{{ store.state.me?.name }}</span></v-btn>
      </template>
      <v-list min-width="210">
        <v-list-item to="/account" :prepend-icon="mdiAccountCircleOutline" title="Your account" />
        <v-list-item :prepend-icon="mdiLogout" title="Sign out" @click="signOut" />
      </v-list>
    </v-menu>
  </v-app-bar>

  <v-main>
    <DemoNotice />
    <div id="main" ref="main" tabindex="-1">
      <v-alert v-if="loadError" type="error" variant="tonal" class="ma-6">{{ loadError }} <v-btn size="small" variant="outlined" class="ml-3" @click="load">Try again</v-btn></v-alert>
      <router-view v-slot="{ Component }"><component :is="Component" :key="$route.name === 'student' ? $route.params.id : $route.name" /></router-view>
    </div>
  </v-main>
</template>

<style scoped>
.skip { position: fixed; top: -60px; left: 12px; z-index: 3000; background: #fff; padding: 10px 16px; }
.skip:focus { top: 8px; }
#main:focus { outline: none; }
.side { border-right: 1px solid var(--line) !important; }
.brand { display: block; padding: 18px 20px 20px; }
.brand img { display: block; mix-blend-mode: multiply; }
nav { padding: 0 10px; display: grid; gap: 2px; }
.nav-item { display: flex; align-items: center; gap: 12px; padding: 9px 12px; border-radius: 6px; color: var(--ink); text-decoration: none; font-weight: 500; }
.nav-item:hover { background: #e4ebdf; }
.nav-item.on { background: var(--green-dark); color: #fff; }
.bar { border-bottom: 1px solid var(--line) !important; }
.search { max-width: 460px; min-width: 0; margin-left: 28px; }
kbd { font: 500 .8125rem/1 Mukta, sans-serif; color: var(--muted); border: 1px solid var(--line); border-radius: 4px; padding: 4px 6px; white-space: nowrap; }
@media (max-width: 1279px) { .search { margin-left: 4px; } }
@media (max-width: 600px) { .bar :deep(.v-spacer) { display: none; } }
</style>
