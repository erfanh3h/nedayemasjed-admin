import { reactive } from 'vue'
import { AdminApi } from '../services/adminApi'
import type { AdminUser } from '../types'

export interface ToastItem {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
}

const THEME_KEY = 'ndy_admin_theme'
const savedTheme = (localStorage.getItem(THEME_KEY) as 'light' | 'dark') || 'light'

let pendingAuthPromise: Promise<void> | null = null

const ROUTE_PERMISSION_ORDER: Array<{ path: string; anyPerm: string[] }> = [
  { path: '/dashboard', anyPerm: ['dashboard.view'] },
  { path: '/finance', anyPerm: ['payments.view', 'campaigns.manage'] },
  { path: '/events', anyPerm: ['events.manage', 'registrations.manage'] },
  { path: '/youth', anyPerm: ['youth.manage', 'events.manage', 'registrations.manage'] },
  { path: '/basij', anyPerm: ['basij.manage', 'events.manage', 'registrations.manage'] },
  { path: '/news', anyPerm: ['posts.manage'] },
  { path: '/media', anyPerm: ['media.manage'] },
  { path: '/users', anyPerm: ['users.manage', 'messages.send'] },
  { path: '/figures-youth', anyPerm: ['figures.manage', 'submissions.manage', 'posts.manage'] },
  { path: '/community', anyPerm: ['submissions.manage'] },
  { path: '/settings', anyPerm: ['settings.manage'] },
  { path: '/system', anyPerm: [] },
]

export const adminStore = reactive({
  admin: null as AdminUser | null,
  checkingAuth: true,
  authResolved: false,
  theme: savedTheme as 'light' | 'dark',
  toasts: [] as ToastItem[],
  quickCashOpen: false,
  financeRefreshTick: 0,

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

  hasPermission(perm: string): boolean {
    const perms = this.admin?.permissions || []
    return perms.includes('*') || perms.includes(perm)
  },

  hasAnyPermission(perms: string[]): boolean {
    if (!perms.length) return true
    return perms.some((p) => this.hasPermission(p))
  },

  firstAccessibleRoute(): string {
    for (const candidate of ROUTE_PERMISSION_ORDER) {
      if (this.hasAnyPermission(candidate.anyPerm)) {
        return candidate.path
      }
    }
    return '/system'
  },

  openQuickCash() {
    if (!this.hasPermission('payments.view')) {
      this.toast('شما مجوز ثبت یا مشاهده پرداخت‌ها را ندارید.', 'error')
      return
    }
    this.quickCashOpen = true
  },

  closeQuickCash() {
    this.quickCashOpen = false
  },

  notifyFinanceUpdated() {
    this.financeRefreshTick += 1
  },

  roleLabel(role?: string): string {
    const map: Record<string, string> = {
      superadmin: 'مدیر کل',
      site_manager: 'مدیر اجرایی سایت',
      editor: 'ویرایشگر محتوا',
      accountant: 'حسابدار نذورات',
      moderator: 'ناظر و پاسخگو',
      basij_manager: 'مسئول پایگاه مقاومت بسیج',
      youth_manager: 'مسئول کانون نوجوانان',
    }
    return role ? map[role] || role : ''
  },

  toggleTheme() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(THEME_KEY, this.theme)
    this.applyTheme()
  },

  async ensureAuth(): Promise<void> {
    if (this.authResolved && (this.admin || !AdminApi.getToken())) {
      return
    }
    if (!pendingAuthPromise) {
      pendingAuthPromise = this.checkAuth().finally(() => {
        pendingAuthPromise = null
      })
    }
    return pendingAuthPromise
  },

  async checkAuth() {
    this.applyTheme()
    if (!AdminApi.getToken()) {
      this.admin = null
      this.checkingAuth = false
      this.authResolved = true
      return
    }
    this.checkingAuth = true
    try {
      const res = await AdminApi.me()
      this.admin = res.admin
    } catch {
      AdminApi.setToken(null)
      this.admin = null
    } finally {
      this.checkingAuth = false
      this.authResolved = true
    }
  },

  logout() {
    AdminApi.setToken(null)
    this.admin = null
    this.quickCashOpen = false
    this.authResolved = true
  },
})
