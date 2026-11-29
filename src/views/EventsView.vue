<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Lock, Plus, Trash2, Users } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CustomFieldSchema, EventItem, EventRegistrationItem } from '../types'

const events = ref<EventItem[]>([])
const loading = ref(true)
const editingId = ref<string | null>(null)
const showForm = ref(false)
const selectedEventForRegs = ref<EventItem | null>(null)
const registrations = ref<EventRegistrationItem[]>([])

const form = reactive({
  title: '',
  summary: '',
  description: '',
  category: 'ceremony' as EventItem['category'],
  location: 'شبستان اصلی مسجد',
  start_at: 'پنج‌شنبه ساعت ۲۰:۰۰',
  capacity: 100,
  requires_auth: false,
  is_paid: false,
  price_toman: 0,
  action_label: 'ثبت‌نام در رویداد',
  cover_image_url: '',
  status: 'published' as EventItem['status'],
  is_featured: false,
  show_in_header: false,
  custom_fields: [] as CustomFieldSchema[],
})

function resetForm() {
  editingId.value = null
  form.title = ''
  form.summary = ''
  form.description = ''
  form.category = 'ceremony'
  form.location = 'شبستان اصلی مسجد'
  form.start_at = ''
  form.capacity = 100
  form.requires_auth = false
  form.is_paid = false
  form.price_toman = 0
  form.action_label = 'ثبت‌نام در رویداد'
  form.cover_image_url = ''
  form.status = 'published'
  form.is_featured = false
  form.show_in_header = false
  form.custom_fields = []
}

function editEvent(evt: EventItem) {
  editingId.value = evt.id
  form.title = evt.title
  form.summary = evt.summary
  form.description = evt.description
  form.category = evt.category
  form.location = evt.location
  form.start_at = evt.start_at
  form.capacity = evt.capacity
  form.requires_auth = evt.requires_auth
  form.is_paid = evt.is_paid
  form.price_toman = evt.price_toman
  form.action_label = evt.action_label
  form.cover_image_url = evt.cover_image_url
  form.status = evt.status
  form.is_featured = evt.is_featured
  form.show_in_header = Boolean(evt.show_in_header)
  form.custom_fields = JSON.parse(JSON.stringify(evt.custom_fields || []))
  showForm.value = true
}

function addCustomField() {
  form.custom_fields.push({
    name: `field_${form.custom_fields.length + 1}`,
    label: 'فیلد جدید',
    field_type: 'text',
    required: false,
    options: [],
    placeholder: '',
  })
}

async function loadEvents() {
  loading.value = true
  try {
    const res = await AdminApi.getEvents()
    events.value = res.items
  } finally {
    loading.value = false
  }
}

async function saveEvent() {
  try {
    if (editingId.value) {
      await AdminApi.updateEvent(editingId.value, { ...form })
      adminStore.toast('رویداد ویرایش شد.', 'success')
    } else {
      await AdminApi.createEvent({ ...form })
      adminStore.toast('رویداد جدید ایجاد شد.', 'success')
    }
    showForm.value = false
    resetForm()
    await loadEvents()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ذخیره رویداد', 'error')
  }
}

async function removeEvent(id: string) {
  await AdminApi.deleteEvent(id)
  adminStore.toast('رویداد حذف شد.', 'info')
  await loadEvents()
}

async function openRegistrations(evt: EventItem) {
  selectedEventForRegs.value = evt
  const res = await AdminApi.getEventRegistrations(evt.id)
  registrations.value = res.items
}

async function changeRegStatus(regId: string, status: EventRegistrationItem['status']) {
  await AdminApi.updateRegistrationStatus(regId, status)
  if (selectedEventForRegs.value) {
    await openRegistrations(selectedEventForRegs.value)
  }
  await loadEvents()
}

function downloadRegsExcel(eventId: string) {
  AdminApi.downloadAuthenticatedFile(`/api/admin/events/${eventId}/registrations.xlsx`, `event-${eventId}-registrations.xlsx`)
}

onMounted(loadEvents)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 style="margin: 0">مدیریت رویدادها و فرم‌ساز پویا</h1>
        <p class="muted" style="margin: 4px 0 0">تعیین سطح دسترسی (نیازمند ورود یا مهمان) و تعریف فیلدهای دلخواه ثبت‌نام</p>
      </div>
      <button v-if="adminStore.hasPermission('events.manage')" class="btn btn-accent" @click="resetForm(); showForm = !showForm">
        <Plus :size="16" /> {{ showForm ? 'بستن فرم' : 'ایجاد رویداد جدید' }}
      </button>
    </div>

    <div v-if="showForm" class="card" style="margin-bottom: 20px">
      <h3 style="margin-top: 0">{{ editingId ? 'ویرایش رویداد' : 'رویداد جدید' }}</h3>
      <form class="form-grid" @submit.prevent="saveEvent">
        <div class="field"><label>عنوان رویداد *</label><input v-model="form.title" class="input" required /></div>
        <div class="field">
          <label>دسته‌بندی</label>
          <select v-model="form.category" class="select">
            <option value="ceremony">مراسم مذهبی</option>
            <option value="class">دوره آموزشی</option>
            <option value="volunteer">خادمی و جهادی</option>
            <option value="conference">نشست و همایش</option>
            <option value="camp">اردو</option>
          </select>
        </div>
        <div class="field"><label>زمان برگزاری *</label><input v-model="form.start_at" class="input" required /></div>
        <div class="field"><label>مکان</label><input v-model="form.location" class="input" /></div>
        <div class="field"><label>ظرفیت (۰ = نامحدود)</label><input v-model.number="form.capacity" type="number" min="0" class="input" /></div>
        <div class="field"><label>عنوان دکمه اقدام</label><input v-model="form.action_label" class="input" /></div>
        <div class="field"><label>وضعیت</label>
          <select v-model="form.status" class="select">
            <option value="published">منتشرشده</option>
            <option value="draft">پیش‌نویس</option>
            <option value="closed">تکمیل / بسته</option>
          </select>
        </div>
        <div class="field"><label>تصویر کاور (لینک رسانه)</label><input v-model="form.cover_image_url" class="input" dir="ltr" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>خلاصه</label><input v-model="form.summary" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات کامل</label><textarea v-model="form.description" class="textarea" rows="3" /></div>

        <div class="toggles" style="grid-column: 1 / -1">
          <label><input v-model="form.requires_auth" type="checkbox" /> <strong>فقط کاربران واردشده (Login Required)</strong> — مهمان اجازه ثبت‌نام ندارد</label>
          <label><input v-model="form.is_paid" type="checkbox" /> رویداد دارای شهریه است</label>
          <label><input v-model="form.is_featured" type="checkbox" /> ویژه در صفحه اصلی</label>
          <label><input v-model="form.show_in_header" type="checkbox" /> نمایش در هدر اصلی سایت</label>
        </div>

        <div v-if="form.is_paid" class="field">
          <label>مبلغ شهریه (تومان)</label>
          <input v-model.number="form.price_toman" type="number" min="0" class="input" />
        </div>

        <div style="grid-column: 1 / -1; border-top: 1px solid var(--border-subtle); padding-top: 14px">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px">
            <strong>فیلدهای سفارشی فرم ثبت‌نام ({{ form.custom_fields.length }})</strong>
            <button type="button" class="btn btn-outline btn-sm" @click="addCustomField"><Plus :size="14" /> افزودن فیلد</button>
          </div>
          <div v-for="(cf, idx) in form.custom_fields" :key="idx" class="cf-row">
            <input v-model="cf.name" class="input" dir="ltr" placeholder="field_key" />
            <input v-model="cf.label" class="input" placeholder="برچسب فارسی" />
            <select v-model="cf.field_type" class="select">
              <option value="text">متنی</option>
              <option value="number">عددی</option>
              <option value="select">لیست انتخابی</option>
              <option value="checkbox">تیک تایید</option>
              <option value="textarea">متن چندخطی</option>
              <option value="image">ارسال تصویر توسط کاربر</option>
              <option value="file">ارسال فایل / مدرک (PDF/تصویر)</option>
            </select>
            <input
              v-if="cf.field_type === 'select'"
              :value="cf.options.join('،')"
              class="input"
              placeholder="گزینه‌ها با کاما"
              @input="cf.options = ($event.target as HTMLInputElement).value.split(/[،,]/).map((s) => s.trim()).filter(Boolean)"
            />
            <label style="display: flex; align-items: center; gap: 4px"><input v-model="cf.required" type="checkbox" /> اجباری</label>
            <button type="button" class="btn btn-danger btn-sm" @click="form.custom_fields.splice(idx, 1)"><Trash2 :size="14" /></button>
          </div>
        </div>

        <div style="grid-column: 1 / -1; display: flex; gap: 10px">
          <button type="submit" class="btn btn-primary">ذخیره رویداد</button>
        </div>
      </form>
    </div>

    <div class="card table-wrap">
      <table>
        <thead>
          <tr><th>عنوان</th><th>دسترسی</th><th>زمان</th><th>ثبت‌نام</th><th>وضعیت</th><th>عملیات</th></tr>
        </thead>
        <tbody>
          <tr v-for="evt in events" :key="evt.id">
            <td><strong>{{ evt.title }}</strong></td>
            <td>
              <span v-if="evt.requires_auth" class="badge"><Lock :size="12" /> فقط اعضا</span>
              <span v-else class="badge badge-green">عضو و مهمان</span>
            </td>
            <td>{{ evt.start_at }}</td>
            <td>{{ evt.registered_count }} / {{ evt.capacity || '∞' }}</td>
            <td><span class="badge badge-blue">{{ evt.status }}</span></td>
            <td style="display: flex; gap: 6px; flex-wrap: wrap">
              <button v-if="adminStore.hasPermission('registrations.manage')" class="btn btn-outline btn-sm" @click="openRegistrations(evt)"><Users :size="14" /> شرکت‌کنندگان</button>
              <button v-if="adminStore.hasPermission('events.manage')" class="btn btn-outline btn-sm" @click="editEvent(evt)">ویرایش</button>
              <button v-if="adminStore.hasPermission('events.manage')" class="btn btn-danger btn-sm" @click="removeEvent(evt.id)"><Trash2 :size="14" /></button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="selectedEventForRegs" class="card" style="margin-top: 20px">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 8px; flex-wrap: wrap">
        <h3 style="margin: 0">فهرست ثبت‌نام‌های «{{ selectedEventForRegs.title }}»</h3>
        <div style="display: flex; gap: 8px">
          <button class="btn btn-accent btn-sm" @click="downloadRegsExcel(selectedEventForRegs.id)">خروجی اکسل (.xlsx)</button>
          <button class="btn btn-outline btn-sm" @click="selectedEventForRegs = null">بستن</button>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>کد پیگیری</th><th>نام</th><th>موبایل</th><th>نوع</th><th>پاسخ‌ها و فایل‌ها</th><th>وضعیت</th></tr></thead>
          <tbody>
            <tr v-for="r in registrations" :key="r.id">
              <td dir="ltr">{{ r.tracking_code }}</td>
              <td>{{ r.full_name }}</td>
              <td dir="ltr">{{ r.mobile }}</td>
              <td><span class="badge" :class="r.actor_type === 'user' ? 'badge-green' : ''">{{ r.actor_type === 'user' ? 'عضو' : 'مهمان' }}</span></td>
              <td>
                <div v-for="(val, key) in r.answers" :key="String(key)" style="font-size: 0.82rem">
                  <strong>{{ key }}:</strong>
                  <a v-if="typeof val === 'string' && val.startsWith('/media/')" :href="val" target="_blank" style="color: var(--accent)">
                    مشاهده فایل پیوست ↗
                  </a>
                  <span v-else> {{ val }}</span>
                </div>
              </td>
              <td>
                <select :value="r.status" class="select" @change="changeRegStatus(r.id, ($event.target as HTMLSelectElement).value as EventRegistrationItem['status'])">
                  <option value="confirmed">تاییدشده</option>
                  <option value="checked_in">حضور ثبت‌شده</option>
                  <option value="pending_payment">در انتظار پرداخت</option>
                  <option value="cancelled">لغوشده</option>
                </select>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </AdminLayout>
</template>

<style scoped>
.page-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
.toggles { display: flex; gap: 18px; flex-wrap: wrap; padding: 8px 0; }
.toggles label { display: flex; align-items: center; gap: 6px; font-size: 0.9rem; }
.cf-row { display: grid; grid-template-columns: 1fr 1.2fr 1fr 1.2fr auto auto; gap: 8px; align-items: center; margin-bottom: 8px; }
@media (max-width: 900px) { .cf-row { grid-template-columns: 1fr; } }
</style>
