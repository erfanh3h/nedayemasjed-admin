<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  Calendar,
  ExternalLink,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Newspaper,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Wallet,
  X,
} from 'lucide-vue-next'
import { adminStore } from '../stores/adminStore'

const router = useRouter()
const logoSrc = `${import.meta.env.BASE_URL}logo.jpg`
const mobileOpen = ref(false)

const allNavItems = [
  { to: '/dashboard', label: 'داشبورد و گزارش‌ها', icon: LayoutDashboard, perms: ['dashboard.view'] },
  { to: '/settings', label: 'تنظیمات و چیدمان سایت', icon: Settings, perms: ['settings.manage'] },
  { to: '/events', label: 'رویدادها و فرم‌ساز', icon: Calendar, perms: ['events.manage', 'registrations.manage'] },
  { to: '/news', label: 'اخبار و اطلاعیه‌ها', icon: Newspaper, perms: ['posts.manage'] },
  { to: '/finance', label: 'نذورات و پرداخت‌ها', icon: Wallet, perms: ['campaigns.manage', 'payments.view'] },
  { to: '/media', label: 'کتابخانه رسانه سرور', icon: Image, perms: ['media.manage'] },
  { to: '/figures-youth', label: 'مسئولین، نوجوانان، بسیج، حدیث و متون', icon: Sparkles, perms: ['submissions.manage', 'youth.manage', 'basij.manage', 'posts.manage'] },
  { to: '/community', label: 'اعضا، سوالات و پیام‌ها', icon: MessageSquare, perms: ['submissions.manage', 'users.manage'] },
  { to: '/system', label: 'مدیران، امنیت و بکاپ', icon: ShieldCheck, perms: [] },
]

const navItems = computed(() =>
  allNavItems.filter((item) => adminStore.hasAnyPermission(item.perms)),
)

function handleLogout() {
  adminStore.logout()
  router.push('/login')
}
</script>

<template>
  <div class="admin-shell">
    <aside class="sidebar" :class="{ open: mobileOpen }">
      <div class="sidebar-brand">
        <img :src="logoSrc" alt="ندای مسجد" class="logo-img" />
        <div>
          <div class="brand-name">ندای مسجد</div>
          <div class="brand-role">{{ adminStore.roleLabel(adminStore.admin?.role) }}</div>
        </div>
        <button class="close-mobile" @click="mobileOpen = false"><X :size="18" /></button>
      </div>

      <nav class="side-nav">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="side-link"
          active-class="active"
          @click="mobileOpen = false"
        >
          <component :is="item.icon" :size="18" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="sidebar-foot">
        <a href="/" target="_blank" class="btn btn-outline btn-sm" style="width: 100%">
          <ExternalLink :size="15" /> مشاهده وب‌سایت عمومی
        </a>
        <button class="btn btn-danger btn-sm" style="width: 100%" @click="handleLogout">
          <LogOut :size="15" /> خروج از پنل
        </button>
      </div>
    </aside>

    <div class="main-col">
      <header class="topbar">
        <div class="topbar-right">
          <button class="icon-btn mobile-only" @click="mobileOpen = true"><Menu :size="18" /></button>
          <span class="muted">پنل مدیریت جامع — {{ adminStore.admin?.full_name }}</span>
        </div>
        <div class="topbar-left">
          <button class="icon-btn" title="تغییر تم" @click="adminStore.toggleTheme()">
            <Sun v-if="adminStore.theme === 'dark'" :size="17" />
            <Moon v-else :size="17" />
          </button>
        </div>
      </header>

      <main class="content-area">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin-shell { display: flex; min-height: 100vh; }
.sidebar {
  width: 260px; flex-shrink: 0; background: var(--bg-sidebar);
  border-left: 1px solid var(--border-subtle); display: flex; flex-direction: column;
  padding: 16px; position: sticky; top: 0; height: 100vh;
}
.sidebar-brand { display: flex; align-items: center; gap: 10px; padding-bottom: 16px; border-bottom: 1px solid var(--border-subtle); }
.logo-img {
  width: 38px; height: 38px; border-radius: 10px; object-fit: cover;
}
.brand-name { font-weight: 800; font-size: 1rem; }
.brand-role { font-size: 0.76rem; color: var(--text-secondary); }
.close-mobile { display: none; margin-right: auto; background: none; border: none; color: var(--text-primary); cursor: pointer; }
.side-nav { display: flex; flex-direction: column; gap: 4px; margin-top: 16px; flex: 1; overflow-y: auto; }
.side-link {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px;
  color: var(--text-secondary); text-decoration: none; font-size: 0.88rem; font-weight: 600;
}
.side-link:hover { background: var(--bg-surface-2); color: var(--text-primary); }
.side-link.active { background: var(--accent-soft); color: var(--accent); }
.sidebar-foot { display: flex; flex-direction: column; gap: 8px; padding-top: 14px; border-top: 1px solid var(--border-subtle); }
.main-col { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.topbar {
  height: 60px; background: var(--bg-surface); border-bottom: 1px solid var(--border-subtle);
  padding: 0 22px; display: flex; align-items: center; justify-content: space-between;
}
.topbar-right { display: flex; align-items: center; gap: 10px; }
.icon-btn {
  width: 36px; height: 36px; border-radius: 9px; border: 1px solid var(--border-strong);
  background: transparent; color: var(--text-primary); display: grid; place-items: center; cursor: pointer;
}
.mobile-only { display: none; }
.content-area { padding: 24px; flex: 1; }
@media (max-width: 960px) {
  .sidebar { position: fixed; right: -280px; z-index: 200; transition: right 0.2s ease; }
  .sidebar.open { right: 0; }
  .mobile-only, .close-mobile { display: grid; }
}
</style>
