<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Eye, EyeOff, Lock, Moon, ShieldCheck, Sun, User } from 'lucide-vue-next'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'

const router = useRouter()
const logoSrc = `${import.meta.env.BASE_URL}logo.jpg`
const username = ref('admin')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  errorMsg.value = ''
  loading.value = true
  try {
    const res = await AdminApi.login(username.value.trim(), password.value)
    AdminApi.setToken(res.access_token)
    adminStore.admin = res.admin
    adminStore.authResolved = true
    adminStore.toast('ورود با موفقیت انجام شد.', 'success')
    router.push(adminStore.firstAccessibleRoute())
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'نام کاربری یا رمز عبور نادرست است'
    errorMsg.value = msg
    adminStore.toast(msg, 'error')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <button
      type="button"
      class="theme-corner-btn"
      :aria-label="adminStore.theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'"
      @click="adminStore.toggleTheme()"
    >
      <Sun v-if="adminStore.theme === 'dark'" :size="17" />
      <Moon v-else :size="17" />
    </button>

    <div class="login-shell">
      <div class="card login-card">
        <div class="login-head">
          <div class="logo-frame">
            <img :src="logoSrc" alt="ندای مسجد" class="login-logo" />
          </div>
          <h1 class="login-title">ورود به پنل مدیریت ندای مسجد</h1>
          <p class="login-subtitle">کنسول یکپارچه مدیریت محتوا، رویدادها، نذورات و گزارش‌های مالی</p>
        </div>

        <div v-if="errorMsg" class="login-error" role="alert">
          {{ errorMsg }}
        </div>

        <form class="form-stack" @submit.prevent="handleLogin">
          <div class="field">
            <label for="admin-username">نام کاربری مدیر</label>
            <div class="input-icon-wrap">
              <User :size="16" class="input-ico" />
              <input
                id="admin-username"
                v-model="username"
                class="input input-padded"
                dir="ltr"
                autocomplete="username"
                placeholder="admin"
                required
              />
            </div>
          </div>

          <div class="field">
            <label for="admin-password">رمز عبور</label>
            <div class="input-icon-wrap">
              <Lock :size="16" class="input-ico" />
              <input
                id="admin-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                class="input input-padded input-padded-left"
                dir="ltr"
                autocomplete="current-password"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                class="eye-btn"
                :aria-label="showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="16" />
                <Eye v-else :size="16" />
              </button>
            </div>
          </div>

          <button type="submit" class="btn btn-primary submit-btn" :disabled="loading">
            <ShieldCheck :size="17" />
            <span>{{ loading ? 'در حال احراز هویت...' : 'ورود به پیشخوان مدیریت' }}</span>
          </button>
        </form>

        <div class="login-footer">
          <a href="/" class="back-site-link">بازگشت به وب‌سایت عمومی ندای مسجد</a>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  position: relative;
  background-color: var(--bg-canvas);
  background-image: radial-gradient(
    circle at 50% 0%,
    color-mix(in srgb, var(--primary) 12%, transparent) 0%,
    transparent 55%
  );
}

.theme-corner-btn {
  position: fixed;
  top: 20px;
  left: 20px;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-primary);
  display: grid;
  place-items: center;
  cursor: pointer;
}

.theme-corner-btn:hover {
  border-color: var(--border-strong);
  background: var(--bg-surface-2);
}

.login-shell {
  width: min(430px, 100%);
}

.login-card {
  padding: 32px 28px 26px;
}

.login-head {
  text-align: center;
  margin-bottom: 24px;
}

.logo-frame {
  width: 64px;
  height: 64px;
  margin: 0 auto 14px;
  padding: 4px;
  border-radius: 16px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface-2);
}

.login-logo {
  width: 100%;
  height: 100%;
  border-radius: 12px;
  object-fit: cover;
  display: block;
}

.login-title {
  margin: 0 0 6px;
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--text-primary);
}

.login-subtitle {
  margin: 0;
  font-size: 0.84rem;
  color: var(--text-secondary);
  line-height: 1.6;
}

.login-error {
  margin-bottom: 16px;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 0.84rem;
  font-weight: 600;
  border: 1px solid color-mix(in srgb, var(--danger) 28%, transparent);
}

.form-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.input-icon-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.input-ico {
  position: absolute;
  right: 12px;
  color: var(--text-tertiary);
  pointer-events: none;
}

.input-padded {
  padding-right: 38px;
}

.input-padded-left {
  padding-left: 40px;
}

.eye-btn {
  position: absolute;
  left: 6px;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--text-secondary);
  display: grid;
  place-items: center;
  cursor: pointer;
}

.eye-btn:hover {
  background: var(--bg-surface-2);
  color: var(--text-primary);
}

.submit-btn {
  width: 100%;
  min-height: 44px;
  margin-top: 4px;
  font-size: 0.9rem;
}

.login-footer {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--border-subtle);
  text-align: center;
}

.back-site-link {
  font-size: 0.82rem;
  color: var(--text-secondary);
  transition: color 0.14s ease;
}

.back-site-link:hover {
  color: var(--primary);
}
</style>
