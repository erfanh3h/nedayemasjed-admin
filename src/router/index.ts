import { createRouter, createWebHistory } from 'vue-router'
import { AdminApi } from '../services/adminApi'

const router = createRouter({
  history: createWebHistory('/admin/'),
  routes: [
    { path: '/login', name: 'login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
    { path: '/', redirect: '/dashboard' },
    { path: '/dashboard', name: 'dashboard', component: () => import('../views/DashboardView.vue') },
    { path: '/settings', name: 'settings', component: () => import('../views/SettingsView.vue') },
    { path: '/events', name: 'events', component: () => import('../views/EventsView.vue') },
    { path: '/news', name: 'news', component: () => import('../views/NewsView.vue') },
    { path: '/finance', name: 'finance', component: () => import('../views/CampaignsPaymentsView.vue') },
    { path: '/media', name: 'media', component: () => import('../views/MediaView.vue') },
    { path: '/community', name: 'community', component: () => import('../views/SubmissionsUsersView.vue') },
    { path: '/system', name: 'system', component: () => import('../views/SystemView.vue') },
  ],
})

router.beforeEach((to) => {
  if (!to.meta.public && !AdminApi.getToken()) {
    return { name: 'login' }
  }
})

export default router
