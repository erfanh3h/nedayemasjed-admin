<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Download } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { AdminUser, AuditLogItem } from '../types'

const admins = ref<AdminUser[]>([])
const logs = ref<AuditLogItem[]>([])

const newAdmin = reactive({ username: '', full_name: '', password: '', role: 'editor' })
const pwForm = reactive({ current: '', next: '' })

async function loadSystem() {
  if (adminStore.admin?.role === 'superadmin') {
    const [aRes, lRes] = await Promise.all([AdminApi.getAdmins(), AdminApi.getAuditLogs()])
    admins.value = aRes.items
    logs.value = lRes.items
  }
}

async function addAdmin() {
  try {
    await AdminApi.createAdmin(newAdmin)
    adminStore.toast('مدیر جدید افزوده شد.', 'success')
    newAdmin.username = ''
    newAdmin.full_name = ''
    newAdmin.password = ''
    await loadSystem()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا', 'error')
  }
}

async function changePw() {
  try {
    await AdminApi.changePassword(pwForm.current, pwForm.next)
    pwForm.current = ''
    pwForm.next = ''
    adminStore.toast('رمز عبور با موفقیت تغییر یافت.', 'success')
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا', 'error')
  }
}

function downloadBackup() {
  AdminApi.downloadAuthenticatedFile('/api/admin/system/backup', 'nedayemasjed-backup.json')
}

onMounted(loadSystem)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <h1 style="margin: 0">مدیریت سیستم، مدیران، امنیت و نسخه پشتیبان</h1>
      <button v-if="adminStore.admin?.role === 'superadmin'" class="btn btn-accent" @click="downloadBackup">
        <Download :size="16" /> دانلود بکاپ کامل JSON
      </button>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 style="margin-top: 0">تغییر رمز عبور من</h3>
        <form style="display: flex; flex-direction: column; gap: 10px" @submit.prevent="changePw">
          <input v-model="pwForm.current" type="password" class="input" placeholder="رمز فعلی" required />
          <input v-model="pwForm.next" type="password" minlength="6" class="input" placeholder="رمز جدید (حداقل ۶ کاراکتر)" required />
          <button type="submit" class="btn btn-primary">تغییر رمز عبور</button>
        </form>
      </div>

      <div v-if="adminStore.admin?.role === 'superadmin'" class="card">
        <h3 style="margin-top: 0">افزودن مدیر جدید</h3>
        <form style="display: flex; flex-direction: column; gap: 10px" @submit.prevent="addAdmin">
          <input v-model="newAdmin.username" class="input" dir="ltr" placeholder="username" required />
          <input v-model="newAdmin.full_name" class="input" placeholder="نام و نام خانوادگی" required />
          <input v-model="newAdmin.password" type="password" minlength="6" class="input" placeholder="رمز عبور" required />
          <select v-model="newAdmin.role" class="select">
            <option value="editor">ویرایشگر محتوا و رویداد</option>
            <option value="accountant">حسابدار و گزارش نذورات</option>
            <option value="superadmin">مدیر کل</option>
          </select>
          <button type="submit" class="btn btn-accent">ایجاد مدیر</button>
        </form>
      </div>
    </div>

    <div v-if="adminStore.admin?.role === 'superadmin'" class="card table-wrap" style="margin-top: 20px">
      <h3 style="margin-top: 0">گزارش وقایع مدیران (Audit Logs)</h3>
      <table>
        <thead><tr><th>مدیر</th><th>عملیات</th><th>موجودیت</th><th>زمان</th></tr></thead>
        <tbody>
          <tr v-for="l in logs" :key="l.id">
            <td>{{ l.admin_username }}</td>
            <td><span class="badge">{{ l.action }}</span></td>
            <td>{{ l.entity_type }} ({{ l.entity_id }})</td>
            <td dir="ltr">{{ l.created_at }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </AdminLayout>
</template>

<style scoped>
.page-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
</style>
