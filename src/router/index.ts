import { createRouter, createWebHistory } from 'vue-router'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'

const router = createRouter({
  history: createWebHistory('/admin/'),
  routes: [
    { path: '/login', name: 'login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
    { path: '/', redirect: '/dashboard' },
    { path: '/dashboard', name: 'dashboard', component: () => import('../views/DashboardView.vue'), meta: { anyPerm: ['dashboard.view'] } },
    { path: '/settings', name: 'settings', component: () => import('../views/SettingsView.vue'), meta: { anyPerm: ['settings.manage'] } },
    { path: '/events', name: 'events', component: () => import('../views/EventsView.vue'), meta: { anyPerm: ['events.manage', 'registrations.manage'] } },
    { path: '/youth', name: 'youth', component: () => import('../views/ProgramsHubView.vue'), props: { section: 'youth' }, meta: { anyPerm: ['youth.manage', 'events.manage', 'registrations.manage'] } },
    { path: '/basij', name: 'basij', component: () => import('../views/ProgramsHubView.vue'), props: { section: 'basij' }, meta: { anyPerm: ['basij.manage', 'events.manage', 'registrations.manage'] } },
    { path: '/programs', redirect: '/youth' },
    { path: '/news', name: 'news', component: () => import('../views/NewsView.vue'), meta: { anyPerm: ['posts.manage'] } },
    { path: '/finance', name: 'finance', component: () => import('../views/CampaignsPaymentsView.vue'), meta: { anyPerm: ['campaigns.manage', 'payments.view'] } },
    { path: '/media', name: 'media', component: () => import('../views/MediaView.vue'), meta: { anyPerm: ['media.manage'] } },
    { path: '/users', name: 'users', component: () => import('../views/UsersView.vue'), meta: { anyPerm: ['users.manage'] } },
    { path: '/figures-youth', name: 'figures-youth', component: () => import('../views/FiguresYouthView.vue'), meta: { anyPerm: ['submissions.manage', 'youth.manage', 'basij.manage', 'posts.manage'] } },
    { path: '/community', name: 'community', component: () => import('../views/SubmissionsUsersView.vue'), meta: { anyPerm: ['submissions.manage', 'users.manage'] } },
    { path: '/system', name: 'system', component: () => import('../views/SystemView.vue') },
  ],
})

router.beforeEach((to) => {
  if (!to.meta.public && !AdminApi.getToken()) {
    return { name: 'login' }
  }
  const anyPerm = to.meta.anyPerm as string[] | undefined
  if (anyPerm && adminStore.admin && !adminStore.hasAnyPermission(anyPerm)) {
    return { name: 'dashboard' }
  }
})

export default router
