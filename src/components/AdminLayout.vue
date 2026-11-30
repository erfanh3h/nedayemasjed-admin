<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  Banknote,
  Calendar,
  ChevronLeft,
  ExternalLink,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Newspaper,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-vue-next'
import QuickCashPaymentModal from './QuickCashPaymentModal.vue'
import { adminStore } from '../stores/adminStore'

const router = useRouter()
const route = useRoute()
const logoSrc = `${import.meta.env.BASE_URL}logo.jpg`
const mobileOpen = ref(false)

interface NavItem {
  to: string
  label: string
  icon: unknown
  perms: string[]
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const navGroupsRaw: NavGroup[] = [
  {
    title: 'نمای کلی و مالی',
    items: [
      { to: '/dashboard', label: 'داشبورد و گزارش‌ها', icon: LayoutDashboard, perms: ['dashboard.view'] },
      { to: '/finance', label: 'نذورات و پرداخت‌ها', icon: Wallet, perms: ['campaigns.manage', 'payments.view'] },
    ],
  },
  {
    title: 'محتوا و رویدادها',
    items: [
      { to: '/events', label: 'رویدادها و فرم‌ساز', icon: Calendar, perms: ['events.manage', 'registrations.manage'] },
      { to: '/youth', label: 'کانون نوجوانان', icon: Sparkles, perms: ['youth.manage', 'events.manage', 'registrations.manage'] },
      { to: '/basij', label: 'پایگاه بسیج', icon: Shield, perms: ['basij.manage', 'events.manage', 'registrations.manage'] },
      { to: '/news', label: 'اخبار و اطلاعیه‌ها', icon: Newspaper, perms: ['posts.manage'] },
      { to: '/media', label: 'رسانه', icon: Image, perms: ['media.manage'] },
    ],
  },
  {
    title: 'جامعه و تشکل‌ها',
    items: [
      { to: '/users', label: 'کاربران ثبت‌نام‌شده', icon: Users, perms: ['users.manage'] },
      { to: '/figures-youth', label: 'مسئولین و محتوای معنوی', icon: Sparkles, perms: ['submissions.manage', 'posts.manage'] },
      { to: '/community', label: 'پیام‌ها و پرسش و پاسخ', icon: MessageSquare, perms: ['submissions.manage'] },
    ],
  },
  {
    title: 'پیکربندی و امنیت',
    items: [
      { to: '/settings', label: 'تنظیمات و چیدمان سایت', icon: Settings, perms: ['settings.manage'] },
      { to: '/system', label: 'مدیران، دسترسی و بکاپ', icon: ShieldCheck, perms: [] },
    ],
  },
]

const navGroups = computed(() =>
  navGroupsRaw
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => adminStore.hasAnyPermission(item.perms)),
    }))
    .filter((group) => group.items.length > 0),
)

const canQuickCash = computed(() => adminStore.hasPermission('payments.view'))

const currentNavLabel = computed(() => {
  for (const group of navGroupsRaw) {
    const found = group.items.find((item) => route.path.startsWith(item.to))
    if (found) return found.label
  }
  return 'داشبورد مدیریت'
})

const adminInitial = computed(() => {
  const name = adminStore.admin?.full_name?.trim()
  return name ? name.slice(0, 1) : 'م'
})

function openQuickCashFromSidebar() {
  mobileOpen.value = false
  adminStore.openQuickCash()
}

function handleLogout() {
  adminStore.logout()
  router.push('/login')
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && mobileOpen.value) {
    mobileOpen.value = false
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <div class="admin-shell">
    <div
      v-if="mobileOpen"
      class="drawer-backdrop"
      aria-hidden="true"
      @click="mobileOpen = false"
    />

    <aside class="sidebar" :class="{ open: mobileOpen }" aria-label="منوی اصلی مدیریت">
      <div class="sidebar-brand">
        <img :src="logoSrc" alt="ندای مسجد" class="logo-img" />
        <div class="brand-meta">
          <div class="brand-name">ندای مسجد</div>
          <div class="brand-role">{{ adminStore.roleLabel(adminStore.admin?.role) || 'پنل مدیریت' }}</div>
        </div>
        <button
          type="button"
          class="icon-btn close-mobile"
          aria-label="بستن منو"
          @click="mobileOpen = false"
        >
          <X :size="18" />
        </button>
      </div>

      <!-- Fast Cash Payment CTA right at top of sidebar for frequent daily mosque workflow -->
      <div v-if="canQuickCash" class="sidebar-quick-action">
        <button type="button" class="quick-cash-side-btn" @click="openQuickCashFromSidebar">
          <Banknote :size="17" />
          <span>ثبت پرداخت نقدی</span>
        </button>
      </div>

      <nav class="side-nav">
        <div v-for="group in navGroups" :key="group.title" class="nav-group">
          <div class="nav-group-title">{{ group.title }}</div>
          <RouterLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="side-link"
            active-class="active"
            @click="mobileOpen = false"
          >
            <component :is="item.icon" :size="17" class="side-icon" />
            <span class="side-label">{{ item.label }}</span>
          </RouterLink>
        </div>
      </nav>

      <div class="sidebar-foot">
        <a href="/" target="_blank" rel="noopener" class="btn btn-outline btn-sm foot-btn">
          <ExternalLink :size="15" />
          <span>مشاهده وب‌سایت</span>
        </a>
        <button type="button" class="btn btn-danger btn-sm foot-btn" @click="handleLogout">
          <LogOut :size="15" />
          <span>خروج از پنل</span>
        </button>
      </div>
    </aside>

    <div class="main-col">
      <header class="topbar">
        <div class="topbar-right">
          <button
            type="button"
            class="icon-btn mobile-only"
            aria-label="باز کردن منوی ناوبری"
            @click="mobileOpen = true"
          >
            <Menu :size="18" />
          </button>
          <nav class="breadcrumb" aria-label="مسیر فعلی">
            <span class="crumb-root">پنل مدیریت</span>
            <ChevronLeft :size="14" class="crumb-sep" />
            <span class="crumb-current">{{ currentNavLabel }}</span>
          </nav>
        </div>

        <div class="topbar-left">
          <button
            v-if="canQuickCash"
            type="button"
            class="topbar-cash-btn"
            @click="adminStore.openQuickCash()"
          >
            <Banknote :size="16" />
            <span>پرداخت نقدی</span>
          </button>

          <button
            type="button"
            class="icon-btn"
            :title="adminStore.theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'"
            :aria-label="adminStore.theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'"
            @click="adminStore.toggleTheme()"
          >
            <Sun v-if="adminStore.theme === 'dark'" :size="17" />
            <Moon v-else :size="17" />
          </button>

          <div class="admin-chip">
            <div class="admin-avatar" aria-hidden="true">{{ adminInitial }}</div>
            <div class="admin-info">
              <span class="admin-name">{{ adminStore.admin?.full_name || 'مدیر سیستم' }}</span>
              <span class="admin-role-sm">{{ adminStore.roleLabel(adminStore.admin?.role) }}</span>
            </div>
          </div>
        </div>
      </header>

      <main class="content-area">
        <div class="content-inner">
          <slot />
        </div>
      </main>
    </div>

    <QuickCashPaymentModal v-if="canQuickCash" />
  </div>
</template>

<style scoped>
.admin-shell {
  display: flex;
  min-height: 100vh;
  background: var(--bg-canvas);
}

.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.6);
  backdrop-filter: blur(3px);
  z-index: 190;
}

.sidebar {
  width: 266px;
  flex-shrink: 0;
  background: var(--bg-sidebar);
  border-left: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  padding: 18px 14px 14px;
  position: sticky;
  top: 0;
  height: 100vh;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 4px 6px 14px;
  border-bottom: 1px solid var(--border-subtle);
}

.logo-img {
  width: 40px;
  height: 40px;
  border-radius: 11px;
  object-fit: cover;
  border: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.brand-meta {
  min-width: 0;
  flex: 1;
}

.brand-name {
  font-weight: 800;
  font-size: 0.98rem;
  color: var(--text-primary);
  line-height: 1.3;
  white-space: nowrap;
}

.brand-role {
  font-size: 0.74rem;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sidebar-quick-action {
  padding: 12px 2px 4px;
}

.quick-cash-side-btn {
  width: 100%;
  min-height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 14px;
  border-radius: 11px;
  border: 1px solid color-mix(in srgb, var(--primary) 85%, transparent);
  background: var(--primary);
  color: #ffffff;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.14s ease, transform 0.14s ease;
}

.quick-cash-side-btn:hover {
  background: var(--primary-hover);
  transform: translateY(-1px);
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 12px;
  flex: 1;
  overflow-y: auto;
  padding-left: 2px;
}

.nav-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.nav-group-title {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--text-tertiary);
  padding: 0 10px 5px;
}

.side-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 8px 12px;
  border-radius: 10px;
  color: var(--text-secondary);
  font-size: 0.85rem;
  font-weight: 600;
  transition: background-color 0.14s ease, color 0.14s ease;
}

.side-link:hover {
  background: var(--bg-surface-2);
  color: var(--text-primary);
}

.side-link.active {
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 700;
}

.side-link.active::before {
  content: '';
  position: absolute;
  right: 0;
  top: 9px;
  bottom: 9px;
  width: 3px;
  border-radius: 3px 0 0 3px;
  background: var(--primary);
}

.side-icon {
  flex-shrink: 0;
}

.side-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sidebar-foot {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--border-subtle);
}

.foot-btn {
  width: 100%;
}

.main-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 100;
  height: 62px;
  background: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border-subtle);
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.topbar-right,
.topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.topbar-cash-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 38px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--primary) 80%, transparent);
  background: var(--primary);
  color: #ffffff;
  font-size: 0.82rem;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.14s ease, transform 0.14s ease;
}

.topbar-cash-btn:hover {
  background: var(--primary-hover);
  transform: translateY(-1px);
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.86rem;
  min-width: 0;
}

.crumb-root {
  color: var(--text-tertiary);
  white-space: nowrap;
}

.crumb-sep {
  color: var(--text-tertiary);
  flex-shrink: 0;
}

.crumb-current {
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.admin-chip {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 4px 4px 4px 10px;
  border-radius: 11px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-subtle);
}

.admin-avatar {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 800;
  font-size: 0.88rem;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.admin-info {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.admin-name {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
}

.admin-role-sm {
  font-size: 0.7rem;
  color: var(--text-secondary);
  white-space: nowrap;
}

.icon-btn {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface-2);
  color: var(--text-primary);
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}

.icon-btn:hover {
  background: var(--bg-surface-hover);
  border-color: var(--border-strong);
}

.mobile-only,
.close-mobile {
  display: none;
}

.content-area {
  padding: 24px 28px 40px;
  flex: 1;
}

.content-inner {
  max-width: 1360px;
  margin-inline: auto;
}

@media (max-width: 960px) {
  .sidebar {
    position: fixed;
    right: -280px;
    top: 0;
    z-index: 200;
    transition: right 0.22s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: var(--shadow-md);
  }
  .sidebar.open {
    right: 0;
  }
  .mobile-only,
  .close-mobile {
    display: grid;
  }
  .topbar {
    padding: 0 16px;
  }
  .content-area {
    padding: 18px 16px 32px;
  }
  .crumb-root,
  .crumb-sep,
  .admin-info {
    display: none;
  }
  .admin-chip {
    padding: 3px;
  }
}

@media (max-width: 640px) {
  .topbar {
    padding: 0 12px;
    height: 56px;
  }
  .topbar-cash-btn {
    height: 34px;
    padding: 0 10px;
    font-size: 0.78rem;
  }
  .content-area {
    padding: 14px 12px 28px;
  }
  .icon-btn {
    width: 34px;
    height: 34px;
  }
}
</style>
