<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { PublicUserItem, SubmissionItem } from '../types'

const submissions = ref<SubmissionItem[]>([])
const users = ref<PublicUserItem[]>([])

async function loadAll() {
  const [sRes, uRes] = await Promise.all([AdminApi.getSubmissions(), AdminApi.getUsers()])
  submissions.value = sRes.items
  users.value = uRes.items
}

async function updateSubStatus(id: string, status: string) {
  await AdminApi.updateSubmission(id, { status })
  adminStore.toast('وضعیت پیام تغییر کرد.', 'success')
  await loadAll()
}

async function toggleUser(id: string) {
  await AdminApi.toggleUserActive(id)
  adminStore.toast('وضعیت کاربر تغییر کرد.', 'info')
  await loadAll()
}

onMounted(loadAll)
</script>

<template>
  <AdminLayout>
    <h1 style="margin-top: 0">پیام‌ها، درخواست‌های مهمان و کاربران عضو</h1>

    <div class="card table-wrap" style="margin-bottom: 20px">
      <h3 style="margin-top: 0">پیام‌ها و درخواست‌های ارسال‌شده ({{ submissions.length }})</h3>
      <table>
        <thead><tr><th>کد</th><th>نوع</th><th>فرستنده</th><th>موبایل</th><th>موضوع و متن</th><th>وضعیت</th></tr></thead>
        <tbody>
          <tr v-for="s in submissions" :key="s.id">
            <td dir="ltr">{{ s.tracking_code }}</td>
            <td><span class="badge">{{ s.type }}</span></td>
            <td>{{ s.full_name }} ({{ s.actor_type === 'user' ? 'عضو' : 'مهمان' }})</td>
            <td dir="ltr">{{ s.mobile }}</td>
            <td><strong>{{ s.subject }}</strong><div class="muted">{{ s.message }}</div></td>
            <td>
              <select :value="s.status" class="select" @change="updateSubStatus(s.id, ($event.target as HTMLSelectElement).value)">
                <option value="new">جدید</option>
                <option value="in_progress">در دست بررسی</option>
                <option value="resolved">رسیدگی‌شده</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card table-wrap">
      <h3 style="margin-top: 0">کاربران عضو وب‌سایت ({{ users.length }})</h3>
      <table>
        <thead><tr><th>نام</th><th>موبایل</th><th>ایمیل</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          <tr v-for="u in users" :key="u.id">
            <td><strong>{{ u.full_name }}</strong></td>
            <td dir="ltr">{{ u.mobile }}</td>
            <td dir="ltr">{{ u.email || '—' }}</td>
            <td><span class="badge" :class="u.is_active ? 'badge-green' : 'badge-red'">{{ u.is_active ? 'فعال' : 'مسدود' }}</span></td>
            <td><button class="btn btn-outline btn-sm" @click="toggleUser(u.id)">تغییر وضعیت</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </AdminLayout>
</template>
