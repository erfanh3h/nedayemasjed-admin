<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { MessageSquare, Search, Send, UserCheck, Users, X } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { PublicUserItem } from '../types'
import { formatIsoToJalaliFull } from '../utils/jalali'

const users = ref<PublicUserItem[]>([])
const loading = ref(true)
const userAffiliationFilter = ref('')
const searchQuery = ref('')

const msgBoxOpen = ref(false)
const msgSending = ref(false)
const msgTarget = reactive<{ id: string; label: string }>({ id: 'all', label: 'همه کاربران فعال' })
const msgForm = reactive({ subject: '', message: '' })

function openMessageComposer(targetId: string, label: string) {
  msgTarget.id = targetId
  msgTarget.label = label
  msgForm.subject = ''
  msgForm.message = ''
  msgBoxOpen.value = true
}

async function sendDirectMessage() {
  if (msgSending.value) return
  msgSending.value = true
  try {
    const res = await AdminApi.sendUserMessage({
      user_id: msgTarget.id,
      subject: msgForm.subject,
      message: msgForm.message,
    })
    adminStore.toast(`پیام با موفقیت برای ${fmt(res.sent_count)} کاربر ارسال شد.`, 'success')
    msgBoxOpen.value = false
    msgForm.subject = ''
    msgForm.message = ''
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ارسال پیام', 'error')
  } finally {
    msgSending.value = false
  }
}

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

const filteredUsers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return users.value
  return users.value.filter(
    (u) =>
      u.full_name.toLowerCase().includes(q) ||
      u.mobile.includes(q) ||
      (u.email || '').toLowerCase().includes(q),
  )
})

const youthCount = computed(() => users.value.filter((u) => u.is_youth_member).length)
const basijCount = computed(() => users.value.filter((u) => u.is_basij_member).length)
const activeCount = computed(() => users.value.filter((u) => u.is_active).length)

async function loadUsers() {
  loading.value = true
  try {
    users.value = (await AdminApi.getUsers(userAffiliationFilter.value || undefined)).items
  } finally {
    loading.value = false
  }
}

async function toggleUserAffiliation(u: PublicUserItem, field: 'is_youth_member' | 'is_basij_member') {
  await AdminApi.updateUserAffiliation(u.id, { [field]: !u[field] })
  adminStore.toast('وضعیت عضویت تشکلی کاربر به‌روزرسانی شد.', 'success')
  await loadUsers()
}

async function toggleUser(id: string) {
  await AdminApi.toggleUserActive(id)
  adminStore.toast('وضعیت حساب کاربر تغییر کرد.', 'info')
  await loadUsers()
}

onMounted(loadUsers)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">کاربران ثبت‌نام‌شده</h1>
        <p class="page-subtitle">مدیریت اعضای وب‌سایت، عضویت‌های نوجوانان و بسیج، ارسال پیام و وضعیت دسترسی حساب‌ها</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-accent btn-sm" @click="openMessageComposer('all', 'همه کاربران فعال')">
          <MessageSquare :size="15" /> ارسال پیام به همه اعضا
        </button>
      </div>
    </div>

    <div v-if="msgBoxOpen" class="card form-panel">
      <div class="card-header">
        <div>
          <h2 class="card-title"><Send :size="16" /> ارسال پیام به: {{ msgTarget.label }}</h2>
          <p class="card-desc">این پیام مستقیماً در بخش «پیام‌ها» در پروفایل کاربری گیرنده نمایش داده می‌شود</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="msgBoxOpen = false">
          <X :size="15" /> بستن
        </button>
      </div>
      <form class="form-grid" @submit.prevent="sendDirectMessage">
        <div class="field" style="grid-column: 1 / -1">
          <label>عنوان / موضوع پیام *</label>
          <input v-model="msgForm.subject" class="input" required placeholder="مثلاً: اطلاعیه جلسه ویژه اعضا..." />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <label>متن پیام *</label>
          <textarea v-model="msgForm.message" class="textarea" rows="3" required placeholder="متن کامل پیام خود را بنویسید..." />
        </div>
        <div style="grid-column: 1 / -1; display: flex; gap: 10px">
          <button type="submit" class="btn btn-primary" :disabled="msgSending">
            <Send :size="14" /> {{ msgSending ? 'در حال ارسال...' : 'ارسال پیام' }}
          </button>
          <button type="button" class="btn btn-outline" @click="msgBoxOpen = false">انصراف</button>
        </div>
      </form>
    </div>

    <div class="grid-kpis" style="margin-bottom: 20px">
      <div class="card mini-stat">
        <span class="muted">کل کاربران ثبت‌نام‌شده</span>
        <strong class="tabular">{{ fmt(users.length) }} کاربر</strong>
      </div>
      <div class="card mini-stat">
        <span class="muted">حساب‌های فعال</span>
        <strong class="tabular" style="color: var(--primary)">{{ fmt(activeCount) }} کاربر</strong>
      </div>
      <div class="card mini-stat">
        <span class="muted">اعضای کانون نوجوانان</span>
        <strong class="tabular">{{ fmt(youthCount) }} نفر</strong>
      </div>
      <div class="card mini-stat">
        <span class="muted">اعضای پایگاه بسیج</span>
        <strong class="tabular">{{ fmt(basijCount) }} نفر</strong>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="searchQuery" class="input" placeholder="جستجو بر اساس نام، شماره موبایل یا ایمیل..." />
        </div>
        <div class="toolbar-group">
          <select v-model="userAffiliationFilter" class="select" style="width: auto; min-width: 175px" @change="loadUsers">
            <option value="">همه اعضا</option>
            <option value="youth">اعضای نوجوانان</option>
            <option value="basij">اعضای بسیج مسجد</option>
          </select>
          <span class="muted tabular">{{ fmt(filteredUsers.length) }} کاربر</span>
        </div>
      </div>

      <div v-if="loading" class="skeleton" style="height: 180px" />
      <div v-else-if="filteredUsers.length === 0" class="empty-box">
        <Users :size="26" class="muted" />
        <div class="empty-box-title">کاربری یافت نشد</div>
      </div>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>نام کاربر</th>
              <th>شماره موبایل</th>
              <th>عضویت‌های تشکلی</th>
              <th>تاریخ ثبت‌نام</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in filteredUsers" :key="u.id">
              <td>
                <div style="display: flex; align-items: center; gap: 6px">
                  <UserCheck :size="15" style="color: var(--primary)" />
                  <strong>{{ u.full_name }}</strong>
                </div>
                <div v-if="u.email" class="muted text-sm" dir="ltr">{{ u.email }}</div>
              </td>
              <td dir="ltr" class="tabular">{{ u.mobile }}</td>
              <td>
                <div style="display: flex; gap: 6px; flex-wrap: wrap">
                  <button
                    type="button"
                    class="btn btn-sm"
                    :class="u.is_youth_member ? 'btn-accent' : 'btn-outline'"
                    @click="toggleUserAffiliation(u, 'is_youth_member')"
                  >
                    {{ u.is_youth_member ? '✓ عضو نوجوانان' : '+ نوجوانان' }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm"
                    :class="u.is_basij_member ? 'btn-primary' : 'btn-outline'"
                    @click="toggleUserAffiliation(u, 'is_basij_member')"
                  >
                    {{ u.is_basij_member ? '✓ عضو بسیج' : '+ بسیج' }}
                  </button>
                </div>
                <div v-if="u.youth_form_answers && Object.keys(u.youth_form_answers).length" class="muted text-sm" style="margin-top: 4px">
                  نوجوانان: {{ Object.values(u.youth_form_answers).filter(Boolean).join(' · ') }}
                </div>
                <div v-if="u.basij_form_answers && Object.keys(u.basij_form_answers).length" class="muted text-sm" style="margin-top: 2px">
                  بسیج: {{ Object.values(u.basij_form_answers).filter(Boolean).join(' · ') }}
                </div>
              </td>
              <td class="tabular text-sm muted">{{ formatIsoToJalaliFull(u.created_at) }}</td>
              <td>
                <span class="badge" :class="u.is_active ? 'badge-green' : 'badge-red'">
                  {{ u.is_active ? 'فعال' : 'مسدود' }}
                </span>
              </td>
              <td>
                <div style="display: flex; gap: 6px; flex-wrap: wrap">
                  <button
                    type="button"
                    class="btn btn-accent btn-sm"
                    @click="openMessageComposer(u.id, `${u.full_name} (${u.mobile})`)"
                  >
                    <MessageSquare :size="13" /> ارسال پیام
                  </button>
                  <button type="button" class="btn btn-outline btn-sm" @click="toggleUser(u.id)">
                    {{ u.is_active ? 'مسدودسازی' : 'فعالسازی' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </AdminLayout>
</template>

<style scoped>
.mini-stat {
  padding: 15px 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mini-stat strong {
  font-size: 1.24rem;
  font-weight: 800;
}
</style>
