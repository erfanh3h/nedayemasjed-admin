<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { BarChart3, Calendar, Clock, Download, Edit3, FolderPlus, Lock, Pin, Plus, Search, Trash2, Users, X } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import CategoryManagerModal from '../components/CategoryManagerModal.vue'
import CoverImageUploader from '../components/CoverImageUploader.vue'
import HashtagInput from '../components/HashtagInput.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CategoryItem, CustomFieldSchema, EventItem, EventRegistrationItem, EventType, PollOptionSchema, PollVoteItem } from '../types'
import { resolveCoverUpload } from '../utils/uploadHelper'

const events = ref<EventItem[]>([])
const loading = ref(true)
const saving = ref(false)
const editingId = ref<string | null>(null)
const showForm = ref(false)
const searchQuery = ref('')
const categoryFilter = ref('')
const typeFilter = ref<'' | EventType>('')
const statusFilter = ref('')
const fromDate = ref('')
const toDate = ref('')
const coverFile = ref<File | null>(null)
const selectedEventForRegs = ref<EventItem | null>(null)
const registrations = ref<EventRegistrationItem[]>([])
const regSearch = ref('')
const selectedPollEvent = ref<EventItem | null>(null)
const pollVotes = ref<PollVoteItem[]>([])

const form = reactive({
  title: '',
  summary: '',
  description: '',
  event_type: 'registration' as EventType,
  category: 'ceremony' as EventItem['category'],
  location: 'شبستان اصلی مسجد',
  start_at: '',
  end_at: '',
  registration_deadline: '',
  capacity: 100,
  requires_auth: false,
  is_paid: false,
  price_toman: 0,
  action_label: 'ثبت‌نام در رویداد',
  cover_image_url: '',
  tags: [] as string[],
  status: 'published' as EventItem['status'],
  is_featured: false,
  show_in_header: false,
  custom_fields: [] as CustomFieldSchema[],
  poll_question: '',
  poll_options: [
    { text: '' },
    { text: '' },
  ] as PollOptionSchema[],
  poll_allow_multiple: false,
  poll_show_results: true,
})

const eventCategories = ref<CategoryItem[]>([])
const showCategoryModal = ref(false)
const categoryLabels = computed<Record<string, string>>(() => {
  const base: Record<string, string> = {
    ceremony: 'مراسم مذهبی',
    class: 'دوره آموزشی',
    volunteer: 'جهادی و خادمی',
    conference: 'نشست و همایش',
    camp: 'اردو',
    youth: 'نوجوانان',
    basij: 'بسیج',
    quran: 'قرآنی و دعا',
    charity: 'خیریه و مواسات',
    sports: 'ورزشی و سلامت',
  }
  for (const c of eventCategories.value) {
    base[c.key] = c.label
  }
  return base
})

async function loadEventCategories() {
  try {
    const res = await AdminApi.getCategories('events')
    eventCategories.value = res.items || []
  } catch {
    // fallback
  }
}

async function onEventCategoryChanged(created?: CategoryItem) {
  await loadEventCategories()
  if (created) form.category = created.key
}

function catLabel(cat: string) {
  return categoryLabels.value[cat] || cat
}

const statusLabels: Record<string, string> = {
  published: 'منتشرشده',
  draft: 'پیش‌نویس',
  closed: 'تکمیل / بسته',
}

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

const filteredEvents = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return events.value.filter((evt) => {
    const etype = evt.event_type || 'registration'
    if (typeFilter.value && etype !== typeFilter.value) return false
    if (categoryFilter.value && evt.category !== categoryFilter.value) return false
    if (statusFilter.value && evt.status !== statusFilter.value) return false
    if (!q) return true
    return (
      evt.title.toLowerCase().includes(q) ||
      (evt.location || '').toLowerCase().includes(q) ||
      (evt.tags || []).some((t) => t.toLowerCase().includes(q))
    )
  })
})

const filteredRegs = computed(() => {
  const q = regSearch.value.trim().toLowerCase()
  if (!q) return registrations.value
  return registrations.value.filter(
    (r) =>
      r.full_name.toLowerCase().includes(q) ||
      r.mobile.includes(q) ||
      r.tracking_code.toLowerCase().includes(q),
  )
})

function resetForm() {
  editingId.value = null
  coverFile.value = null
  form.title = ''
  form.summary = ''
  form.description = ''
  form.event_type = 'registration'
  form.category = 'ceremony'
  form.location = 'شبستان اصلی مسجد'
  form.start_at = ''
  form.end_at = ''
  form.registration_deadline = ''
  form.capacity = 100
  form.requires_auth = false
  form.is_paid = false
  form.price_toman = 0
  form.action_label = 'ثبت‌نام در رویداد'
  form.cover_image_url = ''
  form.tags = []
  form.status = 'published'
  form.is_featured = false
  form.show_in_header = false
  form.custom_fields = []
  form.poll_question = ''
  form.poll_options = [{ text: '' }, { text: '' }]
  form.poll_allow_multiple = false
  form.poll_show_results = true
}

function editEvent(evt: EventItem) {
  editingId.value = evt.id
  coverFile.value = null
  form.title = evt.title
  form.summary = evt.summary
  form.description = evt.description
  form.event_type = evt.event_type || 'registration'
  form.category = evt.category
  form.location = evt.location
  form.start_at = evt.start_at
  form.end_at = evt.end_at || ''
  form.registration_deadline = evt.registration_deadline || ''
  form.capacity = evt.capacity
  form.requires_auth = evt.requires_auth
  form.is_paid = evt.is_paid
  form.price_toman = evt.price_toman
  form.action_label = evt.action_label
  form.cover_image_url = evt.cover_image_url
  form.tags = [...(evt.tags || [])]
  form.status = evt.status
  form.is_featured = evt.is_featured
  form.show_in_header = Boolean(evt.show_in_header)
  form.custom_fields = JSON.parse(JSON.stringify(evt.custom_fields || []))
  form.poll_question = evt.poll_question || ''
  form.poll_options = evt.poll_options?.length
    ? JSON.parse(JSON.stringify(evt.poll_options))
    : [{ text: '' }, { text: '' }]
  form.poll_allow_multiple = Boolean(evt.poll_allow_multiple)
  form.poll_show_results = evt.poll_show_results !== false
  showForm.value = true
}

function addPollOption() {
  form.poll_options.push({ text: '' })
}

function removePollOption(idx: number) {
  if (form.poll_options.length <= 2) {
    adminStore.toast('نظرسنجی باید حداقل ۲ گزینه داشته باشد.', 'error')
    return
  }
  form.poll_options.splice(idx, 1)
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

function addDateCustomField() {
  form.custom_fields.push({
    name: `date_${form.custom_fields.length + 1}`,
    label: 'تاریخ مورد نظر (شمسی)',
    field_type: 'date',
    required: true,
    options: [],
    placeholder: 'انتخاب تاریخ از تقویم شمسی...',
  })
}

async function loadEvents() {
  loading.value = true
  try {
    const res = await AdminApi.getEvents({
      from_date: fromDate.value || undefined,
      to_date: toDate.value || undefined,
    })
    events.value = res.items
  } finally {
    loading.value = false
  }
}

async function saveEvent() {
  if (form.event_type === 'poll') {
    if (!form.poll_question.trim() && !form.title.trim()) {
      adminStore.toast('متن سوال نظرسنجی الزامی است.', 'error')
      return
    }
    const validOpts = form.poll_options.filter((o) => o.text && o.text.trim())
    if (validOpts.length < 2) {
      adminStore.toast('نظرسنجی باید حداقل ۲ گزینه غیرخالی داشته باشد.', 'error')
      return
    }
  }
  saving.value = true
  try {
    const coverUrl = await resolveCoverUpload(form.cover_image_url, coverFile.value, 'events', form.title || form.poll_question)
    const payload = {
      ...form,
      location: form.event_type === 'poll' && !editingId.value && form.location === 'شبستان اصلی مسجد' ? '' : form.location,
      cover_image_url: coverUrl,
      poll_options: form.poll_options
        .filter((o) => o.text && o.text.trim())
        .map((o) => ({ ...(o.id ? { id: o.id } : {}), text: o.text.trim() })),
    }
    if (editingId.value) {
      await AdminApi.updateEvent(editingId.value, payload)
      adminStore.toast('رویداد ویرایش شد.', 'success')
    } else {
      await AdminApi.createEvent(payload)
      adminStore.toast('رویداد جدید ایجاد شد.', 'success')
    }
    showForm.value = false
    resetForm()
    await loadEvents()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ذخیره رویداد', 'error')
  } finally {
    saving.value = false
  }
}

async function removeEvent(id: string) {
  await AdminApi.deleteEvent(id)
  adminStore.toast('رویداد حذف شد.', 'info')
  await loadEvents()
}

async function openRegistrations(evt: EventItem) {
  selectedEventForRegs.value = evt
  regSearch.value = ''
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

async function openPollResults(evt: EventItem) {
  selectedEventForRegs.value = null
  const res = await AdminApi.getEventPollVotes(evt.id)
  selectedPollEvent.value = res.event
  pollVotes.value = res.items
}

const pollOptionMap = computed<Record<string, string>>(() => {
  const map: Record<string, string> = {}
  for (const opt of selectedPollEvent.value?.poll_options || []) {
    if (opt.id) map[opt.id] = opt.text
  }
  return map
})

function downloadPollVotesCsv(eventId: string) {
  AdminApi.downloadAuthenticatedFile(`/api/admin/events/${eventId}/poll-votes.csv`, `poll-votes-${eventId}.csv`)
}

onMounted(() => { loadEvents(); loadEventCategories() })
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">رویدادها و فرم‌ساز پویا</h1>
        <p class="page-subtitle">مدیریت مراسمات، کلاس‌ها، ظرفیت ثبت‌نام، فیلدهای سفارشی و حضور و غیاب</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-outline" @click="showCategoryModal = true">
          <FolderPlus :size="15" />
          <span>دسته‌بندی جدید</span>
        </button>
        <button
          v-if="adminStore.hasPermission('events.manage')"
          type="button"
          class="btn"
          :class="showForm ? 'btn-outline' : 'btn-accent'"
          @click="resetForm(); showForm = !showForm"
        >
          <X v-if="showForm" :size="16" />
          <Plus v-else :size="16" />
          <span>{{ showForm ? 'بستن فرم' : 'ایجاد رویداد جدید' }}</span>
        </button>
      </div>
    </div>

    <div v-if="showForm" class="card form-panel">
      <div class="card-header">
        <h2 class="card-title">{{ editingId ? 'ویرایش رویداد' : 'تعریف رویداد جدید' }}</h2>
        <button type="button" class="btn btn-ghost btn-sm" @click="showForm = false; resetForm()">انصراف</button>
      </div>

      <form class="form-grid" @submit.prevent="saveEvent">
        <div class="field">
          <label>نوع رویداد *</label>
          <select v-model="form.event_type" class="select">
            <option value="registration">رویداد ثبت‌نامی</option>
            <option value="poll">نظرسنجی (بدون ثبت‌نام)</option>
          </select>
        </div>
        <div class="field">
          <label>{{ form.event_type === 'poll' ? 'عنوان کوتاه (اختیاری)' : 'عنوان رویداد *' }}</label>
          <input
            v-model="form.title"
            class="input"
            :required="form.event_type !== 'poll'"
            :placeholder="form.event_type === 'poll' ? 'در صورت خالی بودن، از متن سوال استفاده می‌شود' : ''"
          />
        </div>
        <div class="field">
          <label>دسته‌بندی</label>
          <div style="display: flex; gap: 8px; align-items: center">
            <select v-model="form.category" class="select" style="flex: 1">
              <option v-for="(label, key) in categoryLabels" :key="key" :value="key">{{ label }}</option>
            </select>
            <button type="button" class="btn btn-outline btn-sm" title="ایجاد دسته‌بندی جدید" @click="showCategoryModal = true">
              <Plus :size="14" /> جدید
            </button>
          </div>
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <label>انتخاب یک‌جای بازه تاریخ و ساعت رویداد (تقویم شمسی)</label>
          <PersianDatePicker
            v-model:from-value="form.start_at"
            v-model:to-value="form.end_at"
            range
            enable-time
            placeholder="انتخاب بازه شروع و پایان رویداد از روی تقویم..."
          />
        </div>
        <div class="field">
          <label>{{ form.event_type === 'poll' ? 'زمان شروع / شرح برگزاری (اختیاری)' : 'زمان شروع / شرح برگزاری *' }}</label>
          <PersianDatePicker
            v-model="form.start_at"
            enable-time
            allow-manual-text
            allow-range
            :required="form.event_type !== 'poll'"
            placeholder="انتخاب تاریخ شمسی یا شرح (مثلاً پنج‌شنبه‌ها)..."
          />
        </div>
        <div class="field">
          <label>زمان پایان (اختیاری)</label>
          <PersianDatePicker
            v-model="form.end_at"
            enable-time
            allow-manual-text
            placeholder="انتخاب تاریخ و ساعت پایان..."
          />
        </div>
        <div class="field">
          <label>{{ form.event_type === 'poll' ? 'مهلت شرکت در نظرسنجی (تقویم شمسی)' : 'تاریخ / مهلت ثبت‌نام (تقویم شمسی)' }}</label>
          <PersianDatePicker
            v-model="form.registration_deadline"
            enable-time
            allow-manual-text
            clearable
            :placeholder="form.event_type === 'poll' ? 'انتخاب آخرین مهلت نظرسنجی...' : 'انتخاب آخرین مهلت ثبت‌نام (مثلاً ۱۴۰۵/۰۴/۲۰ - ساعت ۲۳:۵۹)...'"
          />
        </div>
        <div class="field"><label>{{ form.event_type === 'poll' ? 'مکان (اختیاری)' : 'مکان' }}</label><input v-model="form.location" class="input" :placeholder="form.event_type === 'poll' ? 'اختیاری' : ''" /></div>
        <div v-if="form.event_type !== 'poll'" class="field"><label>ظرفیت (۰ = نامحدود)</label><input v-model.number="form.capacity" type="number" min="0" class="input" /></div>
        <div v-if="form.event_type !== 'poll'" class="field"><label>عنوان دکمه اقدام</label><input v-model="form.action_label" class="input" /></div>
        <div class="field">
          <label>وضعیت</label>
          <select v-model="form.status" class="select">
            <option value="published">منتشرشده</option>
            <option value="draft">پیش‌نویس</option>
            <option value="closed">تکمیل / بسته</option>
          </select>
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <CoverImageUploader
            v-model="form.cover_image_url"
            v-model:pending-file="coverFile"
            defer-upload
            category="events"
            :title="form.title"
            label="تصویر شاخص رویداد (انتخاب فایل مستقیم داخل فرم)"
          />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <HashtagInput v-model="form.tags" />
        </div>
        <div class="field" style="grid-column: 1 / -1"><label>خلاصه</label><input v-model="form.summary" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات کامل</label><textarea v-model="form.description" class="textarea" rows="3" /></div>

        <div class="toggles" style="grid-column: 1 / -1">
          <label><input v-model="form.requires_auth" type="checkbox" /> <strong>فقط کاربران واردشده</strong> ({{ form.event_type === 'poll' ? 'مهمان اجازه رای‌دهی ندارد' : 'مهمان اجازه ثبت‌نام ندارد' }})</label>
          <label v-if="form.event_type !== 'poll'"><input v-model="form.is_paid" type="checkbox" /> رویداد دارای شهریه است</label>
          <label><input v-model="form.is_featured" type="checkbox" /> ویژه در صفحه اصلی</label>
          <label><input v-model="form.show_in_header" type="checkbox" /> <strong>سنجاق به نوار بالای هدر</strong> (نمایش در کنار بسیج و نوجوانان)</label>
        </div>

        <div v-if="form.event_type !== 'poll' && form.is_paid" class="field">
          <label>مبلغ شهریه (تومان)</label>
          <input v-model.number="form.price_toman" type="number" min="0" class="input" />
        </div>

        <div v-if="form.event_type === 'poll'" class="cf-builder" style="grid-column: 1 / -1">
          <div class="cf-head">
            <div>
              <strong>تنظیمات و گزینه‌های نظرسنجی ({{ fmt(form.poll_options.length) }})</strong>
              <div class="muted text-sm">کاربران عضو و مهمانان بدون نیاز به ثبت‌نام می‌توانند در این نظرسنجی شرکت کنند</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" @click="addPollOption">
              <Plus :size="14" /> افزودن گزینه
            </button>
          </div>

          <div class="field" style="margin-bottom: 12px">
            <label>متن سوال نظرسنجی *</label>
            <input
              v-model="form.poll_question"
              class="input"
              required
              placeholder="مثلاً: بهترین زمان برگزاری مراسم چه ساعتی است؟"
            />
          </div>

          <div class="toggles" style="padding-top: 0; margin-bottom: 10px">
            <label><input v-model="form.poll_allow_multiple" type="checkbox" /> امکان انتخاب چند گزینه همزمان</label>
            <label><input v-model="form.poll_show_results" type="checkbox" /> نمایش نتایج و درصد آرا به شرکت‌کنندگان</label>
          </div>

          <div v-for="(opt, idx) in form.poll_options" :key="opt.id || idx" class="poll-opt-row">
            <span class="muted tabular" style="min-width: 24px">{{ fmt(idx + 1) }}.</span>
            <input v-model="opt.text" class="input" :placeholder="`متن گزینه ${fmt(idx + 1)}...`" required />
            <button
              type="button"
              class="btn btn-danger btn-sm btn-icon"
              aria-label="حذف گزینه"
              @click="removePollOption(idx)"
            >
              <Trash2 :size="14" />
            </button>
          </div>
        </div>

        <div v-if="form.event_type !== 'poll'" class="cf-builder" style="grid-column: 1 / -1">
          <div class="cf-head">
            <div>
              <strong>فیلدهای سفارشی فرم ثبت‌نام ({{ fmt(form.custom_fields.length) }})</strong>
              <div class="muted text-sm">اطلاعات تکمیلی که هنگام ثبت‌نام از شرکت‌کنندگان دریافت می‌شود</div>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap">
              <button type="button" class="btn btn-outline btn-sm" @click="addDateCustomField">
                <Plus :size="14" /> افزودن فیلد تاریخ
              </button>
              <button type="button" class="btn btn-outline btn-sm" @click="addCustomField">
                <Plus :size="14" /> افزودن فیلد
              </button>
            </div>
          </div>

          <div v-for="(cf, idx) in form.custom_fields" :key="idx" class="cf-row">
            <input v-model="cf.name" class="input" dir="ltr" placeholder="field_key" />
            <input v-model="cf.label" class="input" placeholder="برچسب فارسی" />
            <select v-model="cf.field_type" class="select">
              <option value="text">متنی</option>
              <option value="number">عددی</option>
              <option value="date">تاریخ شمسی (تقویم)</option>
              <option value="date_range">بازه تاریخ شمسی (تقویم)</option>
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
            <label class="cf-req"><input v-model="cf.required" type="checkbox" /> اجباری</label>
            <button type="button" class="btn btn-danger btn-sm btn-icon" aria-label="حذف فیلد" @click="form.custom_fields.splice(idx, 1)">
              <Trash2 :size="14" />
            </button>
          </div>
        </div>

        <div style="grid-column: 1 / -1; display: flex; gap: 10px">
          <button type="submit" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'در حال ارسال و ذخیره...' : editingId ? 'ذخیره تغییرات رویداد' : 'ثبت و انتشار رویداد' }}
          </button>
          <button type="button" class="btn btn-outline" :disabled="saving" @click="showForm = false; resetForm()">بستن</button>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="searchQuery" class="input" placeholder="جستجو در عنوان یا مکان رویداد..." />
        </div>
        <div class="toolbar-group">
          <PersianDatePicker
            v-model:from-value="fromDate"
            v-model:to-value="toDate"
            range
            mode="iso"
            compact
            placeholder="بازه تاریخ ثبت..."
            @range-change="loadEvents"
          />
          <select v-model="typeFilter" class="select" style="width: auto; min-width: 135px">
            <option value="">همه نوع‌ها</option>
            <option value="registration">ثبت‌نامی</option>
            <option value="poll">نظرسنجی</option>
          </select>
          <select v-model="categoryFilter" class="select" style="width: auto; min-width: 145px">
            <option value="">همه دسته‌ها</option>
            <option v-for="(label, key) in categoryLabels" :key="key" :value="key">{{ label }}</option>
          </select>
          <select v-model="statusFilter" class="select" style="width: auto; min-width: 145px">
            <option value="">همه وضعیت‌ها</option>
            <option value="published">منتشرشده</option>
            <option value="draft">پیش‌نویس</option>
            <option value="closed">تکمیل / بسته</option>
          </select>
          <span class="muted tabular">{{ fmt(filteredEvents.length) }} رویداد</span>
        </div>
      </div>

      <div v-if="loading" style="display: flex; flex-direction: column; gap: 10px">
        <div v-for="i in 4" :key="i" class="skeleton" style="height: 52px" />
      </div>

      <div v-else-if="filteredEvents.length === 0" class="empty-box">
        <Calendar :size="28" class="muted" />
        <div class="empty-box-title">رویدادی یافت نشد</div>
        <p class="muted" style="margin: 0">فیلتر را تغییر دهید یا یک رویداد جدید تعریف کنید.</p>
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>عنوان رویداد</th>
              <th>دسترسی</th>
              <th>زمان برگزاری</th>
              <th>ظرفیت / آرا</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="evt in filteredEvents" :key="evt.id">
              <td>
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap">
                  <strong>{{ evt.title }}</strong>
                  <span v-if="evt.event_type === 'poll'" class="badge badge-accent"><BarChart3 :size="11" /> نظرسنجی</span>
                  <span class="badge badge-neutral">{{ catLabel(evt.category) }}</span>
                  <span v-if="evt.show_in_header" class="badge badge-accent"><Pin :size="11" /> سنجاق در هدر</span>
                </div>
                <div class="muted text-sm">{{ evt.location }}</div>
                <div v-if="evt.tags?.length" class="table-tags">
                  <span v-for="t in evt.tags" :key="t" class="table-tag">#{{ t }}</span>
                </div>
              </td>
              <td>
                <span v-if="evt.requires_auth" class="badge"><Lock :size="12" /> فقط اعضا</span>
                <span v-else class="badge badge-green">عضو و مهمان</span>
              </td>
              <td>
                <span v-if="evt.start_at">{{ evt.start_at }}</span>
                <span v-else class="muted">—</span>
                <div v-if="evt.end_at" class="muted text-sm">تا {{ evt.end_at }}</div>
                <div v-if="evt.registration_deadline" class="muted text-sm" style="margin-top: 4px; display: flex; align-items: center; gap: 4px; flex-wrap: wrap">
                  <Clock :size="12" />
                  <span>{{ evt.event_type === 'poll' ? 'مهلت نظرسنجی:' : 'مهلت ثبت‌نام:' }} {{ evt.registration_deadline }}</span>
                  <span v-if="evt.is_registration_expired" class="badge badge-red" style="font-size: 0.7rem">منقضی‌شده</span>
                </div>
              </td>
              <td class="tabular">
                <div v-if="evt.event_type === 'poll'" class="cap-cell">
                  <span>{{ fmt(evt.poll_total_votes || 0) }} رأی</span>
                </div>
                <div v-else class="cap-cell">
                  <span>{{ fmt(evt.registered_count) }} / {{ evt.capacity ? fmt(evt.capacity) : '∞' }}</span>
                  <div v-if="evt.capacity > 0" class="cap-bar">
                    <div
                      class="cap-fill"
                      :style="{ width: `${Math.min(100, Math.round((evt.registered_count / evt.capacity) * 100))}%` }"
                    />
                  </div>
                </div>
              </td>
              <td>
                <span
                  class="badge"
                  :class="evt.status === 'published' ? 'badge-green' : evt.status === 'closed' ? 'badge-red' : 'badge-neutral'"
                >
                  {{ statusLabels[evt.status] || evt.status }}
                </span>
              </td>
              <td>
                <div class="row-actions">
                  <button
                    v-if="evt.event_type === 'poll'"
                    type="button"
                    class="btn btn-outline btn-sm"
                    @click="openPollResults(evt)"
                  >
                    <BarChart3 :size="14" />
                    <span>نتایج نظرسنجی</span>
                  </button>
                  <button
                    v-else-if="adminStore.hasPermission('registrations.manage')"
                    type="button"
                    class="btn btn-outline btn-sm"
                    @click="openRegistrations(evt)"
                  >
                    <Users :size="14" />
                    <span>شرکت‌کنندگان</span>
                  </button>
                  <button
                    v-if="adminStore.hasPermission('events.manage')"
                    type="button"
                    class="btn btn-outline btn-sm"
                    @click="editEvent(evt)"
                  >
                    <Edit3 :size="14" />
                    <span>ویرایش</span>
                  </button>
                  <button
                    v-if="adminStore.hasPermission('events.manage')"
                    type="button"
                    class="btn btn-danger btn-sm btn-icon"
                    :aria-label="`حذف ${evt.title}`"
                    @click="removeEvent(evt.id)"
                  >
                    <Trash2 :size="14" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="selectedEventForRegs" class="card form-panel" style="margin-top: 20px; margin-bottom: 0">
      <div class="card-header">
        <div>
          <h3 class="card-title">فهرست ثبت‌نام‌های «{{ selectedEventForRegs.title }}»</h3>
          <p class="card-desc">{{ fmt(registrations.length) }} ثبت‌نام ثبت‌شده در این رویداد</p>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-accent btn-sm" @click="downloadRegsExcel(selectedEventForRegs.id)">
            <Download :size="14" /> خروجی اکسل (.xlsx)
          </button>
          <button type="button" class="btn btn-outline btn-sm" @click="selectedEventForRegs = null">
            <X :size="14" /> بستن
          </button>
        </div>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="regSearch" class="input" placeholder="جستجو بر اساس نام، موبایل یا کد پیگیری..." />
        </div>
      </div>

      <div v-if="filteredRegs.length === 0" class="empty-box" style="padding: 28px">
        <span class="muted">ثبت‌نامی یافت نشد.</span>
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>کد پیگیری</th>
              <th>نام</th>
              <th>موبایل</th>
              <th>نوع</th>
              <th>پاسخ‌ها و فایل‌ها</th>
              <th>وضعیت</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in filteredRegs" :key="r.id">
              <td dir="ltr" class="tabular"><code>{{ r.tracking_code }}</code></td>
              <td><strong>{{ r.full_name }}</strong></td>
              <td dir="ltr" class="tabular">{{ r.mobile }}</td>
              <td>
                <span class="badge" :class="r.actor_type === 'user' ? 'badge-green' : 'badge-neutral'">
                  {{ r.actor_type === 'user' ? 'عضو' : 'مهمان' }}
                </span>
              </td>
              <td>
                <div v-for="(val, key) in r.answers" :key="String(key)" class="text-sm">
                  <strong>{{ key }}:</strong>
                  <a v-if="typeof val === 'string' && val.startsWith('/media/')" :href="val" target="_blank" style="color: var(--primary)">
                    مشاهده فایل پیوست ↗
                  </a>
                  <span v-else> {{ val }}</span>
                </div>
                <span v-if="!r.answers || !Object.keys(r.answers).length" class="muted">—</span>
              </td>
              <td>
                <select
                  :value="r.status"
                  class="select"
                  style="min-width: 150px"
                  @change="changeRegStatus(r.id, ($event.target as HTMLSelectElement).value as EventRegistrationItem['status'])"
                >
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
    <div v-if="selectedPollEvent" class="card form-panel" style="margin-top: 20px; margin-bottom: 0">
      <div class="card-header">
        <div>
          <h3 class="card-title">نتایج نظرسنجی «{{ selectedPollEvent.title }}»</h3>
          <p class="card-desc">
            {{ selectedPollEvent.poll_question || selectedPollEvent.title }} · مجموع آرا: {{ fmt(selectedPollEvent.poll_total_votes || 0) }}
          </p>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-accent btn-sm" @click="downloadPollVotesCsv(selectedPollEvent.id)">
            <Download :size="14" /> خروجی CSV
          </button>
          <button type="button" class="btn btn-outline btn-sm" @click="selectedPollEvent = null">
            <X :size="14" /> بستن
          </button>
        </div>
      </div>

      <div class="poll-results-admin">
        <div v-for="res in selectedPollEvent.poll_results || []" :key="res.id" class="poll-res-item">
          <div class="poll-res-head">
            <strong>{{ res.text }}</strong>
            <span class="tabular muted">{{ fmt(res.votes_count || 0) }} رأی ({{ fmt(res.percentage || 0) }}٪)</span>
          </div>
          <div class="cap-bar" style="height: 8px">
            <div class="cap-fill" :style="{ width: `${res.percentage || 0}%` }" />
          </div>
        </div>
      </div>

      <div v-if="pollVotes.length === 0" class="empty-box" style="padding: 24px">
        <span class="muted">هنوز رأیی ثبت نشده است.</span>
      </div>

      <div v-else class="table-wrap" style="margin-top: 16px">
        <table>
          <thead>
            <tr>
              <th>نام</th>
              <th>موبایل</th>
              <th>نوع</th>
              <th>گزینه‌های انتخاب‌شده</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="v in pollVotes" :key="v.id">
              <td><strong>{{ v.voter_name || 'مهمان' }}</strong></td>
              <td dir="ltr" class="tabular">{{ v.voter_mobile || '—' }}</td>
              <td>
                <span class="badge" :class="v.actor_type === 'user' ? 'badge-green' : 'badge-neutral'">
                  {{ v.actor_type === 'user' ? 'عضو' : 'مهمان' }}
                </span>
              </td>
              <td>{{ v.option_ids.map((id) => pollOptionMap[id] || id).join('، ') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <CategoryManagerModal
      v-model:open="showCategoryModal"
      scope="events"
      :categories="eventCategories"
      @changed="onEventCategoryChanged"
    />
  </AdminLayout>
</template>

<style scoped>
.toggles {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  padding: 10px 0;
}

.toggles label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.86rem;
  cursor: pointer;
}

.cf-builder {
  border-top: 1px solid var(--border-subtle);
  padding-top: 16px;
}

.cf-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.cf-row {
  display: grid;
  grid-template-columns: 1fr 1.2fr 1fr 1.2fr auto auto;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  padding: 10px;
  border-radius: 10px;
  background: var(--bg-surface-2);
}

.poll-opt-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.poll-results-admin {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 12px;
}

.poll-res-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.poll-res-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
}

.cf-req {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.82rem;
  white-space: nowrap;
}

.cap-cell {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 96px;
}

.cap-bar {
  height: 5px;
  border-radius: 99px;
  background: var(--bg-surface-2);
  overflow: hidden;
}

.cap-fill {
  height: 100%;
  background: var(--primary);
  border-radius: 99px;
}

.row-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

@media (max-width: 900px) {
  .cf-row {
    grid-template-columns: 1fr;
  }
}
</style>
