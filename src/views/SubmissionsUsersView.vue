<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { HelpCircle, Inbox, Plus, Search, Trash2, Users } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import HashtagInput from '../components/HashtagInput.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { FaqItem, SubmissionItem } from '../types'

const submissions = ref<SubmissionItem[]>([])
const faqs = ref<FaqItem[]>([])
const loading = ref(true)
const showFaqForm = ref(false)
const searchQuery = ref('')
const subFromDate = ref('')
const subToDate = ref('')

const canSubmissions = computed(() => adminStore.hasPermission('submissions.manage'))

const activeTab = ref<'submissions' | 'faqs'>('faqs')

const faqForm = reactive({
  question: '',
  answer: '',
  category: 'احکام و معارف',
  tags: [] as string[],
  is_published: true,
  is_featured: false,
  show_asker_name: false,
})

function subTypeLabel(t: string) {
  const map: Record<string, string> = {
    contact: 'تماس با ما',
    prayer: 'درخواست دعا',
    volunteer: 'داوطلبی و خادمی',
    suggestion: 'پیشنهاد و انتقاد',
    admin_message: 'پیام مدیریت به کاربر',
  }
  return map[t] || t
}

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
    if (canSubmissions.value) {
      const [subRes, faqRes] = await Promise.all([
        AdminApi.getSubmissions({
          from_date: subFromDate.value || undefined,
          to_date: subToDate.value || undefined,
        }),
        AdminApi.getFaqs(),
      ])
      submissions.value = subRes.items
      faqs.value = faqRes.items
    }
  } finally {
    loading.value = false
  }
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
  faqForm.tags = []
  showFaqForm.value = false
  adminStore.toast('پرسش و پاسخ ثبت شد.', 'success')
  await loadAll()
}

async function saveFaqRow(f: FaqItem) {
  await AdminApi.updateFaq(f.id, {
    question: f.question,
    answer: f.answer,
    category: f.category,
    tags: f.tags || [],
    is_published: f.is_published,
    is_featured: f.is_featured,
    show_asker_name: Boolean(f.show_asker_name),
  })
  adminStore.toast('پاسخ ذخیره شد.', 'success')
  await loadAll()
}

async function deleteFaq(id: string) {
  await AdminApi.deleteFaq(id)
  adminStore.toast('سوال حذف شد.', 'info')
  await loadAll()
}

onMounted(loadAll)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">پیام‌های مردمی و پرسش و پاسخ</h1>
        <p class="page-subtitle">مدیریت صندوق پیام‌ها، درخواست‌ها و پاسخگویی شرعی</p>
      </div>
      <div class="page-actions">
        <RouterLink to="/users" class="btn btn-outline btn-sm">
          <Users :size="15" /> مدیریت کاربران ثبت‌نام‌شده
        </RouterLink>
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
        :class="{ active: activeTab === 'faqs' }"
        @click="activeTab = 'faqs'; searchQuery = ''"
      >
        <HelpCircle :size="15" />
        <span>پرسش و پاسخ</span>
        <span class="seg-count">({{ fmt(faqs.length) }})</span>
      </button>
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
              <td><span class="badge badge-neutral">{{ subTypeLabel(s.type) }}</span></td>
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
        <div class="field" style="grid-column: 1 / -1"><HashtagInput v-model="faqForm.tags" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>پاسخ</label><textarea v-model="faqForm.answer" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px">
          <div style="display: flex; gap: 16px">
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="faqForm.is_published" type="checkbox" /> منتشرشده</label>
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="faqForm.is_featured" type="checkbox" /> ویژه</label>
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="faqForm.show_asker_name" type="checkbox" /> نمایش نام پرسش‌کننده</label>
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
                <div class="muted text-sm">
                  پرسش‌کننده: {{ f.asked_by || 'مدیریت' }}
                  <span v-if="f.mobile" dir="ltr"> ({{ f.mobile }})</span>
                </div>
                <textarea v-model="f.answer" class="textarea" rows="2" placeholder="پاسخ را بنویسید..." style="margin-top: 8px" />
                <div style="margin-top: 8px">
                  <HashtagInput
                    :model-value="f.tags || []"
                    label=""
                    compact
                    :show-suggestions="false"
                    placeholder="افزودن هشتگ به این پرسش..."
                    @update:model-value="f.tags = $event"
                  />
                </div>
              </td>
              <td><span class="badge badge-neutral">{{ f.category }}</span></td>
              <td>
                <div style="display: flex; flex-direction: column; gap: 6px; font-size: 0.82rem">
                  <label style="display: inline-flex; align-items: center; gap: 6px">
                    <input v-model="f.is_published" type="checkbox" aria-label="وضعیت انتشار" />
                    <span>انتشار عمومی</span>
                  </label>
                  <label style="display: inline-flex; align-items: center; gap: 6px">
                    <input v-model="f.show_asker_name" type="checkbox" aria-label="نمایش نام پرسش‌کننده" />
                    <span>نمایش نام</span>
                  </label>
                </div>
              </td>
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
  </AdminLayout>
</template>
