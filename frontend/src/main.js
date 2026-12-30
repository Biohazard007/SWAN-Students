import '@fontsource/mukta/400.css'
import '@fontsource/mukta/500.css'
import '@fontsource/mukta/600.css'
import '@fontsource/mukta/700.css'
import { createApp } from 'vue'
import { http } from '@/api'
import App from '@/App.vue'
import vuetify from '@/plugins/vuetify'
import router from '@/router'
import store from '@/store'
import '@/styles/main.css'

http.interceptors.request.use((config) => {
  if (store.getters.signedIn) config.headers.Authorization = `Bearer ${store.state.session.accessToken}`
  return config
})
http.interceptors.response.use(undefined, (error) => {
  // Only when a session was in use: a wrong password at sign-in is also a 401.
  if (error.response?.status === 401 && store.getters.signedIn) {
    const next = router.currentRoute.value.fullPath
    store.commit('signOut')
    store.commit('toast', { text: 'Your session ended. Sign in again.', error: true })
    router.push({ name: 'sign-in', query: next === '/' ? {} : { next } })
  }
  return Promise.reject(error)
})

createApp(App).use(store).use(router).use(vuetify).mount('#app')
