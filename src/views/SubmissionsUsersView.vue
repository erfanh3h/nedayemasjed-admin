<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Plus, Trash2 } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { FaqItem, PublicUserItem, SubmissionItem } from '../types'

const submissions = ref<SubmissionItem[]>([])
const users = ref<PublicUserItem[]>([])
const faqs = ref<FaqItem[]>([])
const showFaqForm = ref(false)
const userAffiliationFilter = ref('')

const faqForm = reactive({
  question: '',
  answer: '',
  category: 'احکام و معارف',
  is_published: true,
  is_featured: false,
})

async function loadAll() {
  const tasks: Promise<unknown>[] = []
  if (adminStore.hasPermission('submissions.manage')) {
    tasks.push(AdminApi.getSubmissions().then((r) => (submissions.value = r.items)))
    tasks.push(AdminApi.getFaqs().then((r) => (faqs.value = r.items)))
  }
  if (adminStore.hasPermission('users.manage')) {
    tasks.push(AdminApi.getUsers(userAffiliationFilter.value || undefined).then((r) => (users.value = r.items)))
  }
  await Promise.all(tasks)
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
    <h1 style="margin-top: 0">پیام‌ها، پرسش و پاسخ و کاربران عضو</h1>

    <div v-if="adminStore.hasPermission('submissions.manage')" class="card table-wrap" style="margin-bottom: 20px">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px">
        <h3 style="margin: 0">مدیریت پرسش و پاسخ شرعی / فرهنگی ({{ faqs.length }})</h3>
        <button class="btn btn-accent btn-sm" @click="showFaqForm = !showFaqForm"><Plus :size="14" /> افزودن سوال</button>
      </div>

      <form v-if="showFaqForm" class="grid-2" style="margin-bottom: 14px" @submit.prevent="createFaq">
        <input v-model="faqForm.question" class="input" placeholder="متن پرسش" required />
        <input v-model="faqForm.category" class="input" placeholder="دسته‌بندی" />
        <textarea v-model="faqForm.answer" class="textarea" style="grid-column: 1 / -1" rows="2" placeholder="پاسخ" />
        <div style="display: flex; gap: 12px">
          <label><input v-model="faqForm.is_published" type="checkbox" /> منتشرشده</label>
          <label><input v-model="faqForm.is_featured" type="checkbox" /> ویژه</label>
        </div>
        <div><button type="submit" class="btn btn-primary btn-sm">ثبت</button></div>
      </form>

      <table>
        <thead><tr><th>پرسش و پاسخ</th><th>دسته</th><th>انتشار</th><th>عملیات</th></tr></thead>
        <tbody>
          <tr v-for="f in faqs" :key="f.id">
            <td>
              <strong>{{ f.question }}</strong>
              <div class="muted" style="font-size: 0.78rem">پرسش‌کننده: {{ f.asked_by || 'مدیریت' }}</div>
              <textarea v-model="f.answer" class="textarea" rows="2" placeholder="پاسخ را بنویسید..." style="margin-top: 6px" />
            </td>
            <td>{{ f.category }}</td>
            <td><input v-model="f.is_published" type="checkbox" /></td>
            <td style="display: flex; gap: 6px">
              <button class="btn btn-primary btn-sm" @click="saveFaqRow(f)">ذخیره</button>
              <button class="btn btn-danger btn-sm" @click="deleteFaq(f.id)"><Trash2 :size="14" /></button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="adminStore.hasPermission('submissions.manage')" class="card table-wrap" style="margin-bottom: 20px">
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

    <div v-if="adminStore.hasPermission('users.manage')" class="card table-wrap">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px">
        <h3 style="margin: 0">کاربران عضو وب‌سایت و ارتباط با نوجوانان/بسیج ({{ users.length }})</h3>
        <select v-model="userAffiliationFilter" class="select" style="max-width: 220px" @change="loadAll">
          <option value="">همه اعضا</option>
          <option value="youth">اعضای نوجوانان</option>
          <option value="basij">اعضای بسیج مسجد</option>
        </select>
      </div>
      <table>
        <thead><tr><th>نام</th><th>موبایل</th><th>عضویت‌های اختیاری (نوجوان / بسیج)</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          <tr v-for="u in users" :key="u.id">
            <td><strong>{{ u.full_name }}</strong><div class="muted" dir="ltr">{{ u.email || '' }}</div></td>
            <td dir="ltr">{{ u.mobile }}</td>
            <td>
              <div style="display: flex; gap: 6px; flex-wrap: wrap">
                <button
                  class="btn btn-sm"
                  :class="u.is_youth_member ? 'btn-accent' : 'btn-outline'"
                  @click="toggleUserAffiliation(u, 'is_youth_member')"
                >
                  {{ u.is_youth_member ? '✓ عضو نوجوانان' : '+ نوجوانان' }}
                </button>
                <button
                  class="btn btn-sm"
                  :class="u.is_basij_member ? 'btn-primary' : 'btn-outline'"
                  @click="toggleUserAffiliation(u, 'is_basij_member')"
                >
                  {{ u.is_basij_member ? '✓ عضو بسیج' : '+ بسیج' }}
                </button>
              </div>
              <div v-if="u.youth_form_answers && Object.keys(u.youth_form_answers).length" class="muted" style="font-size: 0.76rem; margin-top: 4px">
                فرم نوجوانان: {{ Object.values(u.youth_form_answers).filter(Boolean).join(' | ') }}
              </div>
              <div v-if="u.basij_form_answers && Object.keys(u.basij_form_answers).length" class="muted" style="font-size: 0.76rem; margin-top: 2px">
                فرم بسیج: {{ Object.values(u.basij_form_answers).filter(Boolean).join(' | ') }}
              </div>
            </td>
            <td><span class="badge" :class="u.is_active ? 'badge-green' : 'badge-red'">{{ u.is_active ? 'فعال' : 'مسدود' }}</span></td>
            <td><button class="btn btn-outline btn-sm" @click="toggleUser(u.id)">تغییر وضعیت</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </AdminLayout>
</template>
