<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Shield } from 'lucide-vue-next'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'

const router = useRouter()
const username = ref('admin')
const password = ref('')
const loading = ref(false)

async function handleLogin() {
  loading.value = true
  try {
    const res = await AdminApi.login(username.value, password.value)
    AdminApi.setToken(res.access_token)
    adminStore.admin = res.admin
    adminStore.toast('ورود با موفقیت انجام شد.', 'success')
    router.push('/dashboard')
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ورود', 'error')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="card login-card">
      <div class="login-head">
        <div class="icon-badge"><Shield :size="24" /></div>
        <h2>ورود به پنل مدیریت ندای مسجد</h2>
        <p class="muted">کنسول کنترل کامل سایت، رویدادها، نذورات و گزارش‌ها</p>
      </div>

      <form class="form-stack" @submit.prevent="handleLogin">
        <div class="field">
          <label>نام کاربری مدیر</label>
          <input v-model="username" class="input" dir="ltr" required />
        </div>
        <div class="field">
          <label>رمز عبور</label>
          <input v-model="password" type="password" class="input" dir="ltr" required />
        </div>
        <button type="submit" class="btn btn-accent" :disabled="loading">
          {{ loading ? 'در حال بررسی...' : 'ورود به پنل' }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.login-page { min-height: 100vh; display: grid; place-items: center; padding: 20px; }
.login-card { width: min(420px, 100%); padding: 30px; }
.login-head { text-align: center; margin-bottom: 20px; }
.icon-badge {
  width: 48px; height: 48px; border-radius: 14px; background: var(--accent-soft); color: var(--accent);
  display: grid; place-items: center; margin: 0 auto 10px;
}
.form-stack { display: flex; flex-direction: column; gap: 14px; }
</style>
