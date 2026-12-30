import { createRouter, createWebHashHistory } from 'vue-router'
import store from '@/store'

const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: (to, from, saved) => saved || (to.path === from.path ? undefined : { top: 0 }),
  routes: [
    { path: '/sign-in', name: 'sign-in', component: () => import('@/views/SignIn.vue'), meta: { title: 'Sign in', open: true } },
    {
      path: '/',
      component: () => import('@/components/AppShell.vue'),
      children: [
        { path: '', name: 'overview', component: () => import('@/views/Overview.vue'), meta: { title: 'Overview' } },
        { path: 'students', name: 'students', component: () => import('@/views/Students.vue'), meta: { title: 'Students' } },
        { path: 'students/new', name: 'new-student', component: () => import('@/views/NewStudent.vue'), meta: { title: 'Add student', needs: 'canEdit' } },
        { path: 'students/:id(\\d+)', name: 'student', component: () => import('@/views/StudentRecord.vue'), meta: { title: 'Student' } },
        { path: 'sponsors', name: 'sponsors', component: () => import('@/views/Sponsors.vue'), meta: { title: 'Sponsors' } },
        { path: 'activity', name: 'activity', component: () => import('@/views/Activity.vue'), meta: { title: 'Activity' } },
        { path: 'team', name: 'team', component: () => import('@/views/Team.vue'), meta: { title: 'Team', needs: 'isAdmin' } },
        { path: 'account', name: 'account', component: () => import('@/views/Account.vue'), meta: { title: 'Your account' } },
        // Version 1 addresses, so old bookmarks keep working
        { path: ':id(\\d+)', redirect: (to) => `/students/${to.params.id}` },
        { path: 'create-student', redirect: '/students/new' },
        { path: 'change-password', redirect: '/account' },
        { path: ':rest(.*)*', name: 'not-found', component: () => import('@/views/NotFound.vue'), meta: { title: 'Page not found' } },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  if (to.meta.open) return store.getters.signedIn ? '/' : true
  const signIn = { name: 'sign-in', query: to.fullPath === '/' ? {} : { next: to.fullPath } }
  if (!store.getters.signedIn) return signIn
  try { await store.dispatch('loadMe') } catch (error) {
    if (error.response?.status === 401) return signIn
    // Offline: let the page open and show its own error.
  }
  if (to.meta.needs && !store.getters[to.meta.needs]) return '/'
})
// After a new release, an open tab asks for files that no longer exist. Load the page fresh, once.
router.onError((error, to) => {
  if (!/dynamically imported module|module script failed/i.test(error.message) || sessionStorage.getItem('reloaded') === to.fullPath) return
  sessionStorage.setItem('reloaded', to.fullPath)
  location.hash = to.fullPath
  location.reload()
})
router.afterEach((to) => { document.title = `${to.meta.title || 'SWAN'} | SWAN Nepal` })

export default router
