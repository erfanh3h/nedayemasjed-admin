<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { Calendar, ClipboardList, Download, Edit3, Plus, Shield, Sparkles, Trash2, X } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import CoverImageUploader from '../components/CoverImageUploader.vue'
import HashtagInput from '../components/HashtagInput.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { BasijProgramItem, EventItem, ProgramEnrollmentItem, YouthProgramItem } from '../types'
import { resolveCoverUpload } from '../utils/uploadHelper'

const props = withDefaults(
  defineProps<{
    section?: 'youth' | 'basij' | 'all'
  }>(),
  {
    section: 'all',
  },
)

const youthPrograms = ref<YouthProgramItem[]>([])
const basijPrograms = ref<BasijProgramItem[]>([])
const allEvents = ref<EventItem[]>([])
const enrollments = ref<ProgramEnrollmentItem[]>([])

const isYouthSection = computed(() => props.section === 'youth' || props.section === 'all')
const isBasijSection = computed(() => props.section === 'basij' || props.section === 'all')

const canYouth = computed(() => isYouthSection.value && adminStore.hasPermission('youth.manage'))
const canBasij = computed(() => isBasijSection.value && adminStore.hasPermission('basij.manage'))
const canEvents = computed(() => adminStore.hasPermission('events.manage'))
const canEnrollments = computed(() => adminStore.hasAnyPermission(['registrations.manage', 'youth.manage', 'basij.manage']))

type TabKey = 'youth' | 'youth_events' | 'basij' | 'basij_events' | 'enrollments'

function defaultTabForSection(): TabKey {
  if (props.section === 'basij') {
    return canBasij.value ? 'basij' : canEvents.value ? 'basij_events' : 'enrollments'
  }
  if (props.section === 'youth') {
    return canYouth.value ? 'youth' : canEvents.value ? 'youth_events' : 'enrollments'
  }
  return canYouth.value ? 'youth' : canBasij.value ? 'basij' : 'enrollments'
}

const activeTab = ref<TabKey>(defaultTabForSection())

const loading = ref(false)

watch(
  () => props.section,
  () => {
    activeTab.value = defaultTabForSection()
    showYouthForm.value = false
    showBasijForm.value = false
    showHubEventForm.value = false
    loadAll()
  },
)

watch(
  () => adminStore.admin?.id,
  (id) => {
    if (id) {
      activeTab.value = defaultTabForSection()
      loadAll()
    }
  },
)

const showYouthForm = ref(false)
const editingYouthId = ref<string | null>(null)
const youthCoverFile = ref<File | null>(null)
const youthForm = reactive({
  title: '',
  category: 'معرفتی و قرآنی',
  description: '',
  event_date: '',
  schedule: '',
  mentor_name: '',
  badge: 'نوجوانان',
  cover_image_url: '',
  action_label: 'اعلام آمادگی / ثبت‌نام',
  action_url: '',
  linked_event_slug: '',
  tags: [] as string[],
  is_active: true,
  order: 1,
})

const showBasijForm = ref(false)
const editingBasijId = ref<string | null>(null)
const basijCoverFile = ref<File | null>(null)
const basijForm = reactive({
  title: '',
  category: 'حلقه صالحین',
  description: '',
  event_date: '',
  schedule: '',
  coordinator_name: '',
  badge: 'بسیج',
  cover_image_url: '',
  action_label: 'اعلام آمادگی / عضویت',
  action_url: '',
  linked_event_slug: '',
  tags: [] as string[],
  is_active: true,
  order: 1,
})

// Quick Youth / Basij Event form inside Content & Events -> Youth & Basij
const showHubEventForm = ref(false)
const editingHubEventId = ref<string | null>(null)
const hubEventCoverFile = ref<File | null>(null)
const savingHubEvent = ref(false)
const hubEventForm = reactive({
  title: '',
  summary: '',
  description: '',
  category: 'youth' as EventItem['category'],
  location: 'شبستان اصلی مسجد',
  start_at: '',
  end_at: '',
  registration_deadline: '',
  capacity: 60,
  requires_auth: false,
  action_label: 'ثبت‌نام در رویداد',
  cover_image_url: '',
  status: 'published' as EventItem['status'],
  is_featured: false,
  show_in_header: false,
  tags: [] as string[],
})

const youthEvents = computed(() => allEvents.value.filter((e) => e.category === 'youth'))
const basijEvents = computed(() => allEvents.value.filter((e) => e.category === 'basij'))
const visibleEnrollments = computed(() => {
  if (props.section === 'youth') return enrollments.value.filter((e) => e.kind === 'youth')
  if (props.section === 'basij') return enrollments.value.filter((e) => e.kind === 'basij')
  return enrollments.value
})

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

async function loadAll() {
  loading.value = true
  try {
    const tasks: Promise<unknown>[] = []
    if (canYouth.value) tasks.push(AdminApi.getYouthPrograms().then((r) => (youthPrograms.value = r.items)))
    if (canBasij.value) tasks.push(AdminApi.getBasijPrograms().then((r) => (basijPrograms.value = r.items)))
    if (adminStore.hasAnyPermission(['events.manage', 'registrations.manage'])) {
      tasks.push(AdminApi.getEvents().then((r) => (allEvents.value = r.items)))
    }
    if (canEnrollments.value) tasks.push(AdminApi.getProgramEnrollments().then((r) => (enrollments.value = r.items)))
    await Promise.all(tasks)
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات', 'error')
  } finally {
    loading.value = false
  }
}

function resetYouth() {
  editingYouthId.value = null
  youthCoverFile.value = null
  Object.assign(youthForm, {
    title: '',
    category: 'معرفتی و قرآنی',
    description: '',
    event_date: '',
    schedule: '',
    mentor_name: '',
    badge: 'نوجوانان',
    cover_image_url: '',
    action_label: 'اعلام آمادگی / ثبت‌نام',
    action_url: '',
    linked_event_slug: '',
    tags: [],
    is_active: true,
    order: youthPrograms.value.length + 1,
  })
}

function editYouth(y: YouthProgramItem) {
  editingYouthId.value = y.id
  youthCoverFile.value = null
  Object.assign(youthForm, { event_date: '', ...y, tags: [...(y.tags || [])] })
  showYouthForm.value = true
}

async function saveYouth() {
  const coverUrl = await resolveCoverUpload(youthForm.cover_image_url, youthCoverFile.value, 'youth', youthForm.title)
  const payload = { ...youthForm, cover_image_url: coverUrl }
  if (editingYouthId.value) {
    await AdminApi.updateYouthProgram(editingYouthId.value, payload)
    adminStore.toast('فعالیت نوجوانان ویرایش شد.', 'success')
  } else {
    await AdminApi.createYouthProgram(payload)
    adminStore.toast('فعالیت جدید نوجوانان اضافه شد.', 'success')
  }
  showYouthForm.value = false
  resetYouth()
  await loadAll()
}

async function deleteYouth(id: string) {
  await AdminApi.deleteYouthProgram(id)
  await loadAll()
}

function resetBasij() {
  editingBasijId.value = null
  basijCoverFile.value = null
  Object.assign(basijForm, {
    title: '',
    category: 'حلقه صالحین',
    description: '',
    event_date: '',
    schedule: '',
    coordinator_name: '',
    badge: 'بسیج',
    cover_image_url: '',
    action_label: 'اعلام آمادگی / عضویت',
    action_url: '',
    linked_event_slug: '',
    tags: [],
    is_active: true,
    order: basijPrograms.value.length + 1,
  })
}

function editBasij(b: BasijProgramItem) {
  editingBasijId.value = b.id
  basijCoverFile.value = null
  Object.assign(basijForm, { event_date: '', ...b, tags: [...(b.tags || [])] })
  showBasijForm.value = true
}

async function saveBasij() {
  const coverUrl = await resolveCoverUpload(basijForm.cover_image_url, basijCoverFile.value, 'basij', basijForm.title)
  const payload = { ...basijForm, cover_image_url: coverUrl }
  if (editingBasijId.value) {
    await AdminApi.updateBasijProgram(editingBasijId.value, payload)
    adminStore.toast('فعالیت بسیج ویرایش شد.', 'success')
  } else {
    await AdminApi.createBasijProgram(payload)
    adminStore.toast('فعالیت جدید بسیج اضافه شد.', 'success')
  }
  showBasijForm.value = false
  resetBasij()
  await loadAll()
}

async function deleteBasij(id: string) {
  await AdminApi.deleteBasijProgram(id)
  await loadAll()
}

function openNewHubEvent(cat: 'youth' | 'basij') {
  editingHubEventId.value = null
  hubEventCoverFile.value = null
  Object.assign(hubEventForm, {
    title: '',
    summary: '',
    description: '',
    category: cat,
    location: 'شبستان اصلی مسجد',
    start_at: '',
    end_at: '',
    registration_deadline: '',
    capacity: 60,
    requires_auth: false,
    action_label: 'ثبت‌نام در رویداد',
    cover_image_url: '',
    status: 'published',
    is_featured: false,
    show_in_header: false,
    tags: [],
  })
  showHubEventForm.value = true
}

function editHubEvent(evt: EventItem) {
  editingHubEventId.value = evt.id
  hubEventCoverFile.value = null
  Object.assign(hubEventForm, {
    title: evt.title,
    summary: evt.summary,
    description: evt.description,
    category: evt.category,
    location: evt.location,
    start_at: evt.start_at,
    end_at: evt.end_at || '',
    registration_deadline: evt.registration_deadline || '',
    capacity: evt.capacity,
    requires_auth: evt.requires_auth,
    action_label: evt.action_label,
    cover_image_url: evt.cover_image_url,
    status: evt.status,
    is_featured: evt.is_featured,
    show_in_header: Boolean(evt.show_in_header),
    tags: [...(evt.tags || [])],
  })
  showHubEventForm.value = true
}

async function saveHubEvent() {
  savingHubEvent.value = true
  try {
    const coverUrl = await resolveCoverUpload(hubEventForm.cover_image_url, hubEventCoverFile.value, 'events', hubEventForm.title)
    const payload = { ...hubEventForm, cover_image_url: coverUrl }
    if (editingHubEventId.value) {
      await AdminApi.updateEvent(editingHubEventId.value, payload)
      adminStore.toast('رویداد ویرایش شد.', 'success')
    } else {
      await AdminApi.createEvent(payload)
      adminStore.toast('رویداد جدید ثبت و در صفحه مرتبط سایت نمایش داده می‌شود.', 'success')
    }
    showHubEventForm.value = false
    await loadAll()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ذخیره رویداد', 'error')
  } finally {
    savingHubEvent.value = false
  }
}

async function deleteHubEvent(id: string) {
  await AdminApi.deleteEvent(id)
  adminStore.toast('رویداد حذف شد.', 'info')
  await loadAll()
}

function downloadEnrollmentsExcel() {
  const suffix = props.section === 'youth' || props.section === 'basij' ? `?kind=${props.section}` : ''
  AdminApi.downloadAuthenticatedFile(`/api/admin/programs/enrollments.xlsx${suffix}`, 'program-enrollments.xlsx')
}

onMounted(loadAll)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">
          {{
            section === 'youth'
              ? 'کانون نوجوانان (فعالیت‌ها و رویدادها)'
              : section === 'basij'
                ? 'پایگاه مقاومت بسیج (فعالیت‌ها و رویدادها)'
                : 'فعالیت‌ها و رویدادهای بسیج و نوجوانان'
          }}
        </h1>
        <p class="page-subtitle">
          {{
            section === 'youth'
              ? 'مدیریت فعالیت‌ها، رویدادهای اختصاصی نوجوانان و اعلام آمادگی‌های صفحه نوجوانان (/youth)'
              : section === 'basij'
                ? 'مدیریت فعالیت‌ها، رویدادهای پایگاه مقاومت بسیج و اعلام آمادگی‌های صفحه بسیج (/basij)'
                : 'مدیریت برنامه‌ها، رویدادهای اختصاصی نوجوانان و پایگاه بسیج و فهرست اعلام آمادگی‌ها'
          }}
        </p>
      </div>
    </div>

    <div class="seg-tabs" role="tablist">
      <button v-if="canYouth" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'youth' }" @click="activeTab = 'youth'; showHubEventForm = false">
        <Sparkles :size="15" /><span>فعالیت‌های نوجوانان</span><span class="seg-count">({{ fmt(youthPrograms.length) }})</span>
      </button>
      <button v-if="isYouthSection && (canYouth || canEvents)" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'youth_events' }" @click="activeTab = 'youth_events'">
        <Calendar :size="15" /><span>رویدادهای نوجوانان</span><span class="seg-count">({{ fmt(youthEvents.length) }})</span>
      </button>
      <button v-if="canBasij" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'basij' }" @click="activeTab = 'basij'; showHubEventForm = false">
        <Shield :size="15" /><span>فعالیت‌های بسیج</span><span class="seg-count">({{ fmt(basijPrograms.length) }})</span>
      </button>
      <button v-if="isBasijSection && (canBasij || canEvents)" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'basij_events' }" @click="activeTab = 'basij_events'">
        <Calendar :size="15" /><span>رویدادهای بسیج</span><span class="seg-count">({{ fmt(basijEvents.length) }})</span>
      </button>
      <button v-if="canEnrollments" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'enrollments' }" @click="activeTab = 'enrollments'">
        <ClipboardList :size="15" /><span>اعلام آمادگی‌ها</span><span class="seg-count">({{ fmt(visibleEnrollments.length) }})</span>
      </button>
    </div>

    <!-- 1. Youth Activities -->
    <div v-if="activeTab === 'youth' && canYouth" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">فعالیت‌ها و حلقه‌های نوجوانان</h2>
          <p class="card-desc">نمایش مستقیم در بخش نوجوانان سایت (/youth)</p>
        </div>
        <button type="button" class="btn btn-accent btn-sm" @click="resetYouth(); showYouthForm = !showYouthForm">
          <X v-if="showYouthForm" :size="14" />
          <Plus v-else :size="14" />
          <span>{{ showYouthForm ? 'بستن فرم' : 'افزودن فعالیت نوجوانان' }}</span>
        </button>
      </div>

      <form v-if="showYouthForm" class="form-grid" style="margin-bottom: 18px" @submit.prevent="saveYouth">
        <div class="field"><label>عنوان برنامه *</label><input v-model="youthForm.title" class="input" required /></div>
        <div class="field"><label>دسته‌بندی *</label><input v-model="youthForm.category" class="input" required /></div>
        <div class="field"><label>تاریخ برگزاری (تقویم شمسی)</label><PersianDatePicker v-model="youthForm.event_date" enable-time allow-range placeholder="انتخاب تاریخ یا بازه شمسی..." /></div>
        <div class="field"><label>برنامه هفتگی / شرح زمان‌بندی</label><input v-model="youthForm.schedule" class="input" placeholder="مثلاً پنج‌شنبه‌ها بعد از نماز مغرب" /></div>
        <div class="field"><label>مربی / مسئول</label><input v-model="youthForm.mentor_name" class="input" /></div>
        <div class="field"><label>برچسب کارت</label><input v-model="youthForm.badge" class="input" /></div>
        <div class="field"><label>اسلاگ رویداد مرتبط</label><input v-model="youthForm.linked_event_slug" class="input" dir="ltr" /></div>
        <div class="field" style="grid-column: 1 / -1">
          <CoverImageUploader
            v-model="youthForm.cover_image_url"
            v-model:pending-file="youthCoverFile"
            defer-upload
            category="youth"
            :title="youthForm.title"
            label="تصویر برنامه نوجوانان (انتخاب فایل مستقیم داخل فرم)"
          />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <HashtagInput v-model="youthForm.tags" />
        </div>
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات</label><textarea v-model="youthForm.description" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center">
          <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="youthForm.is_active" type="checkbox" /> فعال</label>
          <button type="submit" class="btn btn-primary btn-sm">ذخیره فعالیت</button>
        </div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>عنوان</th><th>دسته</th><th>زمان</th><th>مربی</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="y in youthPrograms" :key="y.id">
              <td>
                <strong>{{ y.title }}</strong>
                <div v-if="y.tags?.length" class="table-tags">
                  <span v-for="t in y.tags" :key="t" class="table-tag">#{{ t }}</span>
                </div>
              </td>
              <td><span class="badge badge-neutral">{{ y.category }}</span></td>
              <td><div>{{ y.event_date || '—' }}</div><div v-if="y.schedule" class="muted text-sm">{{ y.schedule }}</div></td>
              <td>{{ y.mentor_name || '—' }}</td>
              <td>
                <div style="display: flex; gap: 6px">
                  <button type="button" class="btn btn-outline btn-sm" @click="editYouth(y)">ویرایش</button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" @click="deleteYouth(y.id)"><Trash2 :size="14" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="!youthPrograms.length"><td colspan="5" class="muted" style="text-align: center; padding: 24px">فعالیتی ثبت نشده است.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 2. Youth Events / 4. Basij Events -->
    <div v-else-if="activeTab === 'youth_events' || activeTab === 'basij_events'" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">
            {{ activeTab === 'youth_events' ? 'رویدادهای اختصاصی نوجوانان' : 'رویدادهای اختصاصی پایگاه بسیج' }}
          </h2>
          <p class="card-desc">
            این رویدادها با دسته‌بندی «{{ activeTab === 'youth_events' ? 'ویژه نوجوانان' : 'پایگاه بسیج' }}» ثبت و مستقیماً در صفحه مربوطه در سایت نمایش داده می‌شوند.
          </p>
        </div>
        <button
          v-if="canEvents"
          type="button"
          class="btn btn-accent btn-sm"
          @click="showHubEventForm ? (showHubEventForm = false) : openNewHubEvent(activeTab === 'youth_events' ? 'youth' : 'basij')"
        >
          <X v-if="showHubEventForm" :size="14" />
          <Plus v-else :size="14" />
          <span>{{ showHubEventForm ? 'بستن فرم' : activeTab === 'youth_events' ? 'رویداد جدید نوجوانان' : 'رویداد جدید بسیج' }}</span>
        </button>
      </div>

      <form v-if="showHubEventForm" class="form-grid" style="margin-bottom: 18px" @submit.prevent="saveHubEvent">
        <div class="field"><label>عنوان رویداد *</label><input v-model="hubEventForm.title" class="input" required /></div>
        <div class="field"><label>مکان برگزاری</label><input v-model="hubEventForm.location" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1">
          <label>انتخاب بازه تاریخ و ساعت برگزاری (تقویم شمسی)</label>
          <PersianDatePicker
            v-model:from-value="hubEventForm.start_at"
            v-model:to-value="hubEventForm.end_at"
            range
            enable-time
            placeholder="انتخاب بازه تاریخ رویداد..."
          />
        </div>
        <div class="field"><label>زمان شروع *</label><PersianDatePicker v-model="hubEventForm.start_at" enable-time allow-manual-text required /></div>
        <div class="field"><label>زمان پایان (اختیاری)</label><PersianDatePicker v-model="hubEventForm.end_at" enable-time allow-manual-text /></div>
        <div class="field"><label>تاریخ / مهلت ثبت‌نام (تقویم شمسی)</label><PersianDatePicker v-model="hubEventForm.registration_deadline" enable-time placeholder="انتخاب آخرین مهلت ثبت‌نام..." /></div>
        <div class="field"><label>ظرفیت (۰ = نامحدود)</label><input v-model.number="hubEventForm.capacity" type="number" min="0" class="input" /></div>
        <div class="field"><label>وضعیت</label>
          <select v-model="hubEventForm.status" class="select">
            <option value="published">منتشرشده</option>
            <option value="draft">پیش‌نویس</option>
            <option value="closed">تکمیل / بسته</option>
          </select>
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <CoverImageUploader
            v-model="hubEventForm.cover_image_url"
            v-model:pending-file="hubEventCoverFile"
            defer-upload
            category="events"
            :title="hubEventForm.title"
            label="تصویر شاخص رویداد"
          />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <HashtagInput v-model="hubEventForm.tags" />
        </div>
        <div class="field" style="grid-column: 1 / -1"><label>خلاصه</label><input v-model="hubEventForm.summary" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات</label><textarea v-model="hubEventForm.description" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px">
          <div style="display: flex; gap: 14px; flex-wrap: wrap">
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="hubEventForm.requires_auth" type="checkbox" /> فقط کاربران عضو</label>
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="hubEventForm.show_in_header" type="checkbox" /> سنجاق در نوار هدر</label>
          </div>
          <button type="submit" class="btn btn-primary btn-sm" :disabled="savingHubEvent">
            {{ savingHubEvent ? 'در حال ذخیره...' : editingHubEventId ? 'ذخیره تغییرات' : 'ثبت و انتشار رویداد' }}
          </button>
        </div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>عنوان رویداد</th><th>زمان</th><th>ثبت‌نام / ظرفیت</th><th>وضعیت</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="evt in (activeTab === 'youth_events' ? youthEvents : basijEvents)" :key="evt.id">
              <td>
                <strong>{{ evt.title }}</strong>
                <div class="muted text-sm">{{ evt.location }}</div>
                <div v-if="evt.tags?.length" class="table-tags">
                  <span v-for="t in evt.tags" :key="t" class="table-tag">#{{ t }}</span>
                </div>
              </td>
              <td>{{ evt.start_at }}<template v-if="evt.end_at"> تا {{ evt.end_at }}</template></td>
              <td class="tabular">{{ fmt(evt.registered_count) }} / {{ evt.capacity ? fmt(evt.capacity) : '∞' }}</td>
              <td><span class="badge" :class="evt.status === 'published' ? 'badge-green' : 'badge-neutral'">{{ evt.status === 'published' ? 'منتشرشده' : evt.status }}</span></td>
              <td>
                <div v-if="canEvents" style="display: flex; gap: 6px">
                  <button type="button" class="btn btn-outline btn-sm" @click="editHubEvent(evt)"><Edit3 :size="14" /> ویرایش</button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" @click="deleteHubEvent(evt.id)"><Trash2 :size="14" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="(activeTab === 'youth_events' ? youthEvents : basijEvents).length === 0">
              <td colspan="5" class="muted" style="text-align: center; padding: 24px">هنوز رویدادی در این بخش ثبت نشده است.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 3. Basij Activities -->
    <div v-else-if="activeTab === 'basij' && canBasij" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">فعالیت‌های پایگاه مقاومت بسیج</h2>
          <p class="card-desc">نمایش مستقیم در بخش پایگاه بسیج سایت (/basij)</p>
        </div>
        <button type="button" class="btn btn-accent btn-sm" @click="resetBasij(); showBasijForm = !showBasijForm">
          <X v-if="showBasijForm" :size="14" />
          <Plus v-else :size="14" />
          <span>{{ showBasijForm ? 'بستن فرم' : 'افزودن فعالیت بسیج' }}</span>
        </button>
      </div>

      <form v-if="showBasijForm" class="form-grid" style="margin-bottom: 18px" @submit.prevent="saveBasij">
        <div class="field"><label>عنوان برنامه *</label><input v-model="basijForm.title" class="input" required /></div>
        <div class="field"><label>دسته‌بندی *</label><input v-model="basijForm.category" class="input" required /></div>
        <div class="field"><label>تاریخ برگزاری (تقویم شمسی)</label><PersianDatePicker v-model="basijForm.event_date" enable-time allow-range placeholder="انتخاب تاریخ یا بازه شمسی..." /></div>
        <div class="field"><label>برنامه هفتگی / شرح زمان‌بندی</label><input v-model="basijForm.schedule" class="input" placeholder="مثلاً دوشنبه‌ها ساعت ۱۸" /></div>
        <div class="field"><label>مسئول / سرگروه</label><input v-model="basijForm.coordinator_name" class="input" /></div>
        <div class="field"><label>برچسب کارت</label><input v-model="basijForm.badge" class="input" /></div>
        <div class="field"><label>اسلاگ رویداد مرتبط</label><input v-model="basijForm.linked_event_slug" class="input" dir="ltr" /></div>
        <div class="field" style="grid-column: 1 / -1">
          <CoverImageUploader
            v-model="basijForm.cover_image_url"
            v-model:pending-file="basijCoverFile"
            defer-upload
            category="basij"
            :title="basijForm.title"
            label="تصویر فعالیت بسیج (انتخاب فایل مستقیم داخل فرم)"
          />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <HashtagInput v-model="basijForm.tags" />
        </div>
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات</label><textarea v-model="basijForm.description" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center">
          <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="basijForm.is_active" type="checkbox" /> فعال</label>
          <button type="submit" class="btn btn-primary btn-sm">ذخیره فعالیت بسیج</button>
        </div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>عنوان</th><th>دسته</th><th>زمان</th><th>مسئول</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="b in basijPrograms" :key="b.id">
              <td>
                <strong>{{ b.title }}</strong>
                <div v-if="b.tags?.length" class="table-tags">
                  <span v-for="t in b.tags" :key="t" class="table-tag">#{{ t }}</span>
                </div>
              </td>
              <td><span class="badge badge-neutral">{{ b.category }}</span></td>
              <td><div>{{ b.event_date || '—' }}</div><div v-if="b.schedule" class="muted text-sm">{{ b.schedule }}</div></td>
              <td>{{ b.coordinator_name || '—' }}</td>
              <td>
                <div style="display: flex; gap: 6px">
                  <button type="button" class="btn btn-outline btn-sm" @click="editBasij(b)">ویرایش</button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" @click="deleteBasij(b.id)"><Trash2 :size="14" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="!basijPrograms.length"><td colspan="5" class="muted" style="text-align: center; padding: 24px">فعالیتی ثبت نشده است.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 5. Enrollments -->
    <div v-else-if="activeTab === 'enrollments' && canEnrollments" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">اعلام آمادگی‌های ثبت‌شده</h2>
          <p class="card-desc">درخواست‌های عضویت و شرکت در فعالیت‌های نوجوانان و بسیج</p>
        </div>
        <button type="button" class="btn btn-accent btn-sm" @click="downloadEnrollmentsExcel">
          <Download :size="14" /> خروجی اکسل (.xlsx)
        </button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>کد پیگیری</th><th>بخش</th><th>برنامه</th><th>نام</th><th>موبایل</th><th>نوع کاربر</th></tr></thead>
          <tbody>
            <tr v-for="e in visibleEnrollments" :key="e.id">
              <td dir="ltr" class="tabular"><code>{{ e.tracking_code }}</code></td>
              <td><span class="badge badge-neutral">{{ e.kind === 'youth' ? 'نوجوانان' : 'بسیج' }}</span></td>
              <td><strong>{{ e.program_title }}</strong></td>
              <td>{{ e.full_name }}</td>
              <td dir="ltr" class="tabular">{{ e.mobile }}</td>
              <td><span class="badge badge-blue">{{ e.actor_type === 'user' ? 'عضو' : 'مهمان' }}</span></td>
            </tr>
            <tr v-if="!visibleEnrollments.length"><td colspan="6" class="muted" style="text-align: center; padding: 24px">هنوز اعلام آمادگی ثبت نشده است.</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </AdminLayout>
</template>
