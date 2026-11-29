<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { HelpCircle, Inbox, Plus, Search, Trash2, Users } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { FaqItem, PublicUserItem, SubmissionItem } from '../types'

const submissions = ref<SubmissionItem[]>([])
const users = ref<PublicUserItem[]>([])
const faqs = ref<FaqItem[]>([])
const loading = ref(true)
const showFaqForm = ref(false)
const userAffiliationFilter = ref('')
const searchQuery = ref('')
const subFromDate = ref('')
const subToDate = ref('')

const canSubmissions = computed(() => adminStore.hasPermission('submissions.manage'))
const canUsers = computed(() => adminStore.hasPermission('users.manage'))

const activeTab = ref<'submissions' | 'faqs' | 'users'>(canSubmissions.value ? 'submissions' : 'users')

const faqForm = reactive({
  question: '',
  answer: '',
  category: 'احکام و معارف',
  is_published: true,
  is_featured: false,
})

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

const filteredSubmissions = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return submissions.value
  return submissions.value.filter(
    (s) =>
      s.full_name.toLowerCase().includes(q) ||
      s.subject.toLowerCase().includes(q) ||
      s.tracking_code.toLowerCase().includes(q),
  )
})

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

const filteredFaqs = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return faqs.value
  return faqs.value.filter(
    (f) => f.question.toLowerCase().includes(q) || (f.answer || '').toLowerCase().includes(q),
  )
})

async function loadAll() {
  loading.value = true
  try {
    const tasks: Promise<unknown>[] = []
    if (canSubmissions.value) {
      tasks.push(
        AdminApi.getSubmissions({
          from_date: subFromDate.value || undefined,
          to_date: subToDate.value || undefined,
        }).then((r) => (submissions.value = r.items)),
      )
      tasks.push(AdminApi.getFaqs().then((r) => (faqs.value = r.items)))
    }
    if (canUsers.value) {
      tasks.push(AdminApi.getUsers(userAffiliationFilter.value || undefined).then((r) => (users.value = r.items)))
    }
    await Promise.all(tasks)
  } finally {
    loading.value = false
  }
}

async function toggleUserAffiliation(u: PublicUserItem, field: 'is_youth_member' | 'is_basij_member') {
  await AdminApi.updateUserAffiliation(u.id, { [field]: !u[field] })
  adminStore.toast('وضعیت عضویت اختیاری کاربر به‌روزرسانی شد.', 'success')
  await loadAll()
}

async function updateSubStatus(id: string, status: string) {
  await AdminApi.updateSubmission(id, { status })
  adminStore.toast('وضعیت پیام تغییر کرد.', 'success')
  await loadAll()
}

async function createFaq() {
  await AdminApi.createFaq({ ...faqForm })
  faqForm.question = ''
  faqForm.answer = ''
  showFaqForm.value = false
  adminStore.toast('پرسش و پاسخ ثبت شد.', 'success')
  await loadAll()
}

async function saveFaqRow(f: FaqItem) {
  await AdminApi.updateFaq(f.id, {
    question: f.question,
    answer: f.answer,
    category: f.category,
    is_published: f.is_published,
    is_featured: f.is_featured,
  })
  adminStore.toast('پاسخ ذخیره شد.', 'success')
  await loadAll()
}

async function deleteFaq(id: string) {
  await AdminApi.deleteFaq(id)
  adminStore.toast('سوال حذف شد.', 'info')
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
    <div class="page-head">
      <div>
        <h1 class="page-title">اعضا، پرسش و پاسخ و پیام‌ها</h1>
        <p class="page-subtitle">مدیریت صندوق پیام‌های مردمی، پاسخگویی شرعی و فهرست کاربران عضو</p>
      </div>
      <div class="page-actions">
        <button
          v-if="canSubmissions && activeTab === 'faqs'"
          type="button"
          class="btn btn-accent btn-sm"
          @click="showFaqForm = !showFaqForm"
        >
          <Plus :size="15" /> {{ showFaqForm ? 'بستن فرم' : 'افزودن پرسش و پاسخ' }}
        </button>
      </div>
    </div>

    <div class="seg-tabs" role="tablist">
      <button
        v-if="canSubmissions"
        type="button"
        role="tab"
        class="seg-tab"
        :class="{ active: activeTab === 'submissions' }"
        @click="activeTab = 'submissions'; searchQuery = ''"
      >
        <Inbox :size="15" />
        <span>پیام‌ها و درخواست‌ها</span>
        <span class="seg-count">({{ fmt(submissions.length) }})</span>
      </button>
      <button
        v-if="canSubmissions"
        type="button"
        role="tab"
        class="seg-tab"
        :class="{ active: activeTab === 'faqs' }"
        @click="activeTab = 'faqs'; searchQuery = ''"
      >
        <HelpCircle :size="15" />
        <span>پرسش و پاسخ شرعی</span>
        <span class="seg-count">({{ fmt(faqs.length) }})</span>
      </button>
      <button
        v-if="canUsers"
        type="button"
        role="tab"
        class="seg-tab"
        :class="{ active: activeTab === 'users' }"
        @click="activeTab = 'users'; searchQuery = ''"
      >
        <Users :size="15" />
        <span>کاربران عضو وب‌سایت</span>
        <span class="seg-count">({{ fmt(users.length) }})</span>
      </button>
    </div>

    <!-- Tab 1: Submissions -->
    <div v-if="activeTab === 'submissions' && canSubmissions" class="card">
      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="searchQuery" class="input" placeholder="جستجو در نام، موضوع یا کد پیگیری..." />
        </div>
        <div class="toolbar-group">
          <PersianDatePicker
            v-model:from-value="subFromDate"
            v-model:to-value="subToDate"
            range
            mode="iso"
            compact
            placeholder="بازه تاریخ پیام..."
            @range-change="loadAll"
          />
          <span class="muted tabular">{{ fmt(filteredSubmissions.length) }} پیام</span>
        </div>
      </div>

      <div v-if="loading" class="skeleton" style="height: 180px" />
      <div v-else-if="filteredSubmissions.length === 0" class="empty-box">
        <Inbox :size="26" class="muted" />
        <div class="empty-box-title">پیامی یافت نشد</div>
      </div>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>کد</th>
              <th>نوع</th>
              <th>فرستنده</th>
              <th>موبایل</th>
              <th>موضوع و متن</th>
              <th>وضعیت رسیدگی</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in filteredSubmissions" :key="s.id">
              <td dir="ltr" class="tabular"><code>{{ s.tracking_code }}</code></td>
              <td><span class="badge badge-neutral">{{ s.type }}</span></td>
              <td>
                <strong>{{ s.full_name }}</strong>
                <div class="muted text-sm">{{ s.actor_type === 'user' ? 'کاربر عضو' : 'مهمان' }}</div>
              </td>
              <td dir="ltr" class="tabular">{{ s.mobile }}</td>
              <td>
                <strong>{{ s.subject }}</strong>
                <div class="muted text-sm" style="max-width: 360px">{{ s.message }}</div>
              </td>
              <td>
                <select
                  :value="s.status"
                  class="select"
                  style="min-width: 140px"
                  @change="updateSubStatus(s.id, ($event.target as HTMLSelectElement).value)"
                >
                  <option value="new">جدید</option>
                  <option value="in_progress">در دست بررسی</option>
                  <option value="resolved">رسیدگی‌شده</option>
                </select>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Tab 2: FAQs -->
    <div v-else-if="activeTab === 'faqs' && canSubmissions" class="card">
      <form v-if="showFaqForm" class="form-grid" style="margin-bottom: 18px; padding-bottom: 16px; border-bottom: 1px solid var(--border-subtle)" @submit.prevent="createFaq">
        <div class="field"><label>متن پرسش *</label><input v-model="faqForm.question" class="input" required /></div>
        <div class="field"><label>دسته‌بندی</label><input v-model="faqForm.category" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>پاسخ</label><textarea v-model="faqForm.answer" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px">
          <div style="display: flex; gap: 16px">
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="faqForm.is_published" type="checkbox" /> منتشرشده</label>
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="faqForm.is_featured" type="checkbox" /> ویژه</label>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">ثبت پرسش و پاسخ</button>
        </div>
      </form>

      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="searchQuery" class="input" placeholder="جستجو در پرسش‌ها و پاسخ‌ها..." />
        </div>
      </div>

      <div v-if="filteredFaqs.length === 0" class="empty-box">
        <HelpCircle :size="26" class="muted" />
        <div class="empty-box-title">پرسشی ثبت نشده است</div>
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>پرسش و پاسخ</th>
              <th>دسته‌بندی</th>
              <th>انتشار</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in filteredFaqs" :key="f.id">
              <td style="min-width: 300px">
                <strong>{{ f.question }}</strong>
                <div class="muted text-sm">پرسش‌کننده: {{ f.asked_by || 'مدیریت' }}</div>
                <textarea v-model="f.answer" class="textarea" rows="2" placeholder="پاسخ را بنویسید..." style="margin-top: 8px" />
              </td>
              <td><span class="badge badge-neutral">{{ f.category }}</span></td>
              <td><input v-model="f.is_published" type="checkbox" aria-label="وضعیت انتشار" /></td>
              <td>
                <div style="display: flex; gap: 6px">
                  <button type="button" class="btn btn-primary btn-sm" @click="saveFaqRow(f)">ذخیره</button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" aria-label="حذف سوال" @click="deleteFaq(f.id)">
                    <Trash2 :size="14" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Tab 3: Users -->
    <div v-else-if="activeTab === 'users' && canUsers" class="card">
      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="searchQuery" class="input" placeholder="جستجو بر اساس نام یا موبایل کاربر..." />
        </div>
        <div class="toolbar-group">
          <select v-model="userAffiliationFilter" class="select" style="width: auto; min-width: 170px" @change="loadAll">
            <option value="">همه اعضا</option>
            <option value="youth">اعضای نوجوانان</option>
            <option value="basij">اعضای بسیج مسجد</option>
          </select>
          <span class="muted tabular">{{ fmt(filteredUsers.length) }} کاربر</span>
        </div>
      </div>

      <div v-if="filteredUsers.length === 0" class="empty-box">
        <Users :size="26" class="muted" />
        <div class="empty-box-title">کاربری یافت نشد</div>
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>نام کاربر</th>
              <th>شماره موبایل</th>
              <th>عضویت‌های تشکلی (نوجوان / بسیج)</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in filteredUsers" :key="u.id">
              <td>
                <strong>{{ u.full_name }}</strong>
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
              <td>
                <span class="badge" :class="u.is_active ? 'badge-green' : 'badge-red'">
                  {{ u.is_active ? 'فعال' : 'مسدود' }}
                </span>
              </td>
              <td>
                <button type="button" class="btn btn-outline btn-sm" @click="toggleUser(u.id)">
                  {{ u.is_active ? 'مسدودسازی' : 'فعالسازی' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </AdminLayout>
</template>
