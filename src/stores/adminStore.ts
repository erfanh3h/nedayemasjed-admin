import { reactive } from 'vue'
import { AdminApi } from '../services/adminApi'
import type { AdminUser } from '../types'

interface ToastItem {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
}

const THEME_KEY = 'nedayemasjed_admin_theme'

export const adminStore = reactive({
  admin: null as AdminUser | null,
  theme: (localStorage.getItem(THEME_KEY) as 'dark' | 'light' | null) || 'dark',
  checkingAuth: true,
  toasts: [] as ToastItem[],

  toast(message: string, type: 'success' | 'error' | 'info' = 'info') {
    const id = Date.now() + Math.random()
    this.toasts.push({ id, message, type })
    setTimeout(() => {
      const idx = this.toasts.findIndex((t) => t.id === id)
      if (idx !== -1) this.toasts.splice(idx, 1)
    }, 4000)
  },

  applyTheme() {
    document.documentElement.setAttribute('data-theme', this.theme)
  },

  toggleTheme() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(THEME_KEY, this.theme)
    this.applyTheme()
  },

  async checkAuth() {
    this.applyTheme()
    if (!AdminApi.getToken()) {
      this.admin = null
      this.checkingAuth = false
      return
    }
    try {
      const res = await AdminApi.me()
      this.admin = res.admin
    } catch {
      AdminApi.setToken(null)
      this.admin = null
    } finally {
      this.checkingAuth = false
    }
  },

  logout() {
    AdminApi.setToken(null)
    this.admin = null
  },
})
