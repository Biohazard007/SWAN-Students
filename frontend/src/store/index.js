import { createStore } from 'vuex'
import api from '@/api'
import { decorate } from '@/lib/students'

const SESSION = 'loggedInAdmin'
function savedSession () {
  try { return JSON.parse(localStorage.getItem(SESSION)) } catch { return null }
}

export default createStore({
  state: {
    session: savedSession(),
    me: null,
    students: null, // null until first loaded
    toast: { show: false, text: '', error: false },
  },
  getters: {
    signedIn: (state) => !!state.session?.accessToken,
    canEdit: (state) => state.me?.role === 'admin' || state.me?.role === 'editor',
    isAdmin: (state) => state.me?.role === 'admin',
  },
  mutations: {
    signIn (state, session) {
      state.session = session
      localStorage.setItem(SESSION, JSON.stringify(session))
    },
    signOut (state) {
      Object.assign(state, { session: null, me: null, students: null })
      localStorage.removeItem(SESSION)
      localStorage.removeItem('adminDetails') // left behind by version 1
    },
    setMe (state, me) { state.me = me },
    setStudents (state, students) { state.students = students.map(decorate) },
    toast (state, { text, error = false }) { state.toast = { show: true, text, error } },
    hideToast (state) { state.toast = { ...state.toast, show: false } },
  },
  actions: {
    async loadMe ({ state, commit }) { if (!state.me) commit('setMe', await api.me()) },
    async loadStudents ({ commit }) { commit('setStudents', await api.students()) },
  },
})
