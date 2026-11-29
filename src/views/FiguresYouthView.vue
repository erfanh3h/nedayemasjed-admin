<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { BookOpen, ClipboardList, Download, Pin, Plus, Quote, Shield, Sparkles, Trash2, UserCheck } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import CoverImageUploader from '../components/CoverImageUploader.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import { resolveCoverUpload } from '../utils/uploadHelper'
import type {
  BasijProgramItem,
  DevotionalTextItem,
  HadithItem,
  MosqueFigureItem,
  ProgramEnrollmentItem,
  YouthProgramItem,
} from '../types'

const figures = ref<MosqueFigureItem[]>([])
const youthPrograms = ref<YouthProgramItem[]>([])
const basijPrograms = ref<BasijProgramItem[]>([])
const enrollments = ref<ProgramEnrollmentItem[]>([])
const hadiths = ref<HadithItem[]>([])
const devotionalTexts = ref<DevotionalTextItem[]>([])

const canFigures = computed(() => adminStore.hasPermission('submissions.manage'))
const canYouth = computed(() => adminStore.hasPermission('youth.manage'))
const canBasij = computed(() => adminStore.hasPermission('basij.manage'))
const canEnrollments = computed(() => adminStore.hasAnyPermission(['registrations.manage', 'youth.manage', 'basij.manage']))
const canSpiritual = computed(() => adminStore.hasPermission('posts.manage'))

type TabKey = 'figures' | 'youth' | 'basij' | 'enrollments' | 'hadiths' | 'devotionals'
const activeTab = ref<TabKey>(
  canFigures.value ? 'figures' : canYouth.value ? 'youth' : canBasij.value ? 'basij' : 'hadiths',
)

const showFigureForm = ref(false)
const editingFigureId = ref<string | null>(null)
const figurePhotoFile = ref<File | null>(null)
const figureForm = reactive({
  full_name: '',
  role_title: '',
  bio: '',
  photo_url: '',
  phone: '',
  mobile: '',
  eitaa_id: '',
  office_hours: '',
  is_active: true,
  show_on_home: true,
  order: 1,
})

const showYouthForm = ref(false)
const editingYouthId = ref<string | null>(null)
const youthCoverFile = ref<File | null>(null)
const youthForm = reactive({
  title: '',
  category: 'معرفتی و قرآنی',
  description: '',
  schedule: '',
  mentor_name: '',
  badge: 'نوجوانان',
  cover_image_url: '',
  action_label: 'اعلام آمادگی / ثبت‌نام',
  action_url: '',
  linked_event_slug: '',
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
  schedule: '',
  coordinator_name: '',
  badge: 'بسیج',
  cover_image_url: '',
  action_label: 'اعلام آمادگی / عضویت',
  action_url: '',
  linked_event_slug: '',
  is_active: true,
  order: 1,
})

const hadithForm = reactive({ text_ar: '', text_fa: '', source: '' })
const devotionalForm = reactive({
  collection: 'sahifa' as DevotionalTextItem['collection'],
  category: 'دعا و نیایش',
  title: '',
  text_ar: '',
  text_fa: '',
  source: '',
  order: 1,
})

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

async function loadAll() {
  const tasks: Promise<unknown>[] = []
  if (canFigures.value) tasks.push(AdminApi.getFigures().then((r) => (figures.value = r.items)))
  if (canYouth.value) tasks.push(AdminApi.getYouthPrograms().then((r) => (youthPrograms.value = r.items)))
  if (canBasij.value) tasks.push(AdminApi.getBasijPrograms().then((r) => (basijPrograms.value = r.items)))
  if (canEnrollments.value) tasks.push(AdminApi.getProgramEnrollments().then((r) => (enrollments.value = r.items)))
  if (canSpiritual.value) {
    tasks.push(AdminApi.getHadiths().then((r) => (hadiths.value = r.items)))
    tasks.push(AdminApi.getDevotionalTexts().then((r) => (devotionalTexts.value = r.items)))
  }
  await Promise.all(tasks)
}

function resetFigure() {
  editingFigureId.value = null
  figurePhotoFile.value = null
  Object.assign(figureForm, {
    full_name: '',
    role_title: '',
    bio: '',
    photo_url: '',
    phone: '',
    mobile: '',
    eitaa_id: '',
    office_hours: '',
    is_active: true,
    show_on_home: true,
    order: figures.value.length + 1,
  })
}

function editFigure(f: MosqueFigureItem) {
  editingFigureId.value = f.id
  figurePhotoFile.value = null
  Object.assign(figureForm, f)
  showFigureForm.value = true
}

async function saveFigure() {
  try {
    const photoUrl = await resolveCoverUpload(figureForm.photo_url, figurePhotoFile.value, 'figures', figureForm.full_name)
    const payload = { ...figureForm, photo_url: photoUrl }
    if (editingFigureId.value) {
      await AdminApi.updateFigure(editingFigureId.value, payload)
      adminStore.toast('مشخصات مسئول ویرایش شد.', 'success')
    } else {
      await AdminApi.createFigure(payload)
      adminStore.toast('شخصیت جدید اضافه شد.', 'success')
    }
    showFigureForm.value = false
    resetFigure()
    await loadAll()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ذخیره مشخصات', 'error')
  }
}

async function deleteFigure(id: string) {
  await AdminApi.deleteFigure(id)
  adminStore.toast('حذف شد.', 'info')
  await loadAll()
}

function resetYouth() {
  editingYouthId.value = null
  youthCoverFile.value = null
  Object.assign(youthForm, {
    title: '',
    category: 'معرفتی و قرآنی',
    description: '',
    schedule: '',
    mentor_name: '',
    badge: 'نوجوانان',
    cover_image_url: '',
    action_label: 'اعلام آمادگی / ثبت‌نام',
    action_url: '',
    linked_event_slug: '',
    is_active: true,
    order: youthPrograms.value.length + 1,
  })
}

function editYouth(y: YouthProgramItem) {
  editingYouthId.value = y.id
  youthCoverFile.value = null
  Object.assign(youthForm, y)
  showYouthForm.value = true
}

async function saveYouth() {
  try {
    const coverUrl = await resolveCoverUpload(youthForm.cover_image_url, youthCoverFile.value, 'youth', youthForm.title)
    const payload = { ...youthForm, cover_image_url: coverUrl }
    if (editingYouthId.value) {
      await AdminApi.updateYouthProgram(editingYouthId.value, payload)
      adminStore.toast('برنامه نوجوانان ویرایش شد.', 'success')
    } else {
      await AdminApi.createYouthProgram(payload)
      adminStore.toast('برنامه جدید نوجوانان اضافه شد.', 'success')
    }
    showYouthForm.value = false
    resetYouth()
    await loadAll()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ذخیره برنامه', 'error')
  }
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
    schedule: '',
    coordinator_name: '',
    badge: 'بسیج',
    cover_image_url: '',
    action_label: 'اعلام آمادگی / عضویت',
    action_url: '',
    linked_event_slug: '',
    is_active: true,
    order: basijPrograms.value.length + 1,
  })
}

function editBasij(b: BasijProgramItem) {
  editingBasijId.value = b.id
  basijCoverFile.value = null
  Object.assign(basijForm, b)
  showBasijForm.value = true
}

async function saveBasij() {
  try {
    const coverUrl = await resolveCoverUpload(basijForm.cover_image_url, basijCoverFile.value, 'basij', basijForm.title)
    const payload = { ...basijForm, cover_image_url: coverUrl }
    if (editingBasijId.value) {
      await AdminApi.updateBasijProgram(editingBasijId.value, payload)
      adminStore.toast('برنامه بسیج ویرایش شد.', 'success')
    } else {
      await AdminApi.createBasijProgram(payload)
      adminStore.toast('برنامه جدید بسیج اضافه شد.', 'success')
    }
    showBasijForm.value = false
    resetBasij()
    await loadAll()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ذخیره برنامه بسیج', 'error')
  }
}

async function deleteBasij(id: string) {
  await AdminApi.deleteBasijProgram(id)
  await loadAll()
}

async function addHadith() {
  await AdminApi.createHadith({ ...hadithForm, is_active: true })
  hadithForm.text_ar = ''
  hadithForm.text_fa = ''
  hadithForm.source = ''
  adminStore.toast('حدیث جدید ثبت شد.', 'success')
  await loadAll()
}

async function removeHadith(id: string) {
  await AdminApi.deleteHadith(id)
  await loadAll()
}

async function pinHadithToday(id: string) {
  const res = await AdminApi.pinHadithToday(id)
  adminStore.toast(res.is_pinned_today ? 'این حدیث برای امروز انتخاب شد.' : 'انتخاب دستی برداشته شد.', 'success')
  await loadAll()
}

function downloadEnrollmentsExcel() {
  AdminApi.downloadAuthenticatedFile('/api/admin/programs/enrollments.xlsx', 'program-enrollments.xlsx')
}

async function addDevotional() {
  await AdminApi.createDevotionalText({ ...devotionalForm, is_active: true })
  devotionalForm.title = ''
  devotionalForm.text_ar = ''
  devotionalForm.text_fa = ''
  devotionalForm.source = ''
  adminStore.toast('متن معنوی با موفقیت ثبت شد.', 'success')
  await loadAll()
}

async function removeDevotional(id: string) {
  await AdminApi.deleteDevotionalText(id)
  await loadAll()
}

function collectionLabel(c: DevotionalTextItem['collection']) {
  return c === 'sahifa' ? 'صحیفه سجادیه' : c === 'mafatih' ? 'مفاتیح الجنان' : 'نهج‌البلاغه'
}

onMounted(loadAll)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">مسئولین، تشکل‌ها و محتوای معنوی</h1>
        <p class="page-subtitle">مدیریت ارکان مسجد، کانون نوجوانان، پایگاه مقاومت بسیج، کلام نور و کتابخانه ادعیه</p>
      </div>
    </div>

    <div class="seg-tabs" role="tablist">
      <button v-if="canFigures" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'figures' }" @click="activeTab = 'figures'">
        <UserCheck :size="15" /><span>مسئولین مسجد</span><span class="seg-count">({{ fmt(figures.length) }})</span>
      </button>
      <button v-if="canYouth" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'youth' }" @click="activeTab = 'youth'">
        <Sparkles :size="15" /><span>نوجوانان</span><span class="seg-count">({{ fmt(youthPrograms.length) }})</span>
      </button>
      <button v-if="canBasij" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'basij' }" @click="activeTab = 'basij'">
        <Shield :size="15" /><span>پایگاه بسیج</span><span class="seg-count">({{ fmt(basijPrograms.length) }})</span>
      </button>
      <button v-if="canEnrollments" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'enrollments' }" @click="activeTab = 'enrollments'">
        <ClipboardList :size="15" /><span>اعلام آمادگی‌ها</span><span class="seg-count">({{ fmt(enrollments.length) }})</span>
      </button>
      <button v-if="canSpiritual" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'hadiths' }" @click="activeTab = 'hadiths'">
        <Quote :size="15" /><span>کلام نور</span><span class="seg-count">({{ fmt(hadiths.length) }})</span>
      </button>
      <button v-if="canSpiritual" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'devotionals' }" @click="activeTab = 'devotionals'">
        <BookOpen :size="15" /><span>ادعیه و متون</span><span class="seg-count">({{ fmt(devotionalTexts.length) }})</span>
      </button>
    </div>

    <!-- 1. Mosque Figures -->
    <div v-if="activeTab === 'figures' && canFigures" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">امام جماعت، هیئت امنا و مسئولین مسجد</h2>
          <p class="card-desc">نمایش در صفحه اصلی و بخش ارتباط با مسجد</p>
        </div>
        <button type="button" class="btn btn-accent btn-sm" @click="resetFigure(); showFigureForm = !showFigureForm">
          <Plus :size="14" /> {{ showFigureForm ? 'بستن فرم' : 'افزودن شخصیت' }}
        </button>
      </div>

      <form v-if="showFigureForm" class="form-grid" style="margin-bottom: 18px" @submit.prevent="saveFigure">
        <div class="field"><label>نام و عنوان *</label><input v-model="figureForm.full_name" class="input" required /></div>
        <div class="field"><label>مسئولیت / سمت *</label><input v-model="figureForm.role_title" class="input" required placeholder="مثلاً امام جماعت" /></div>
        <div class="field"><label>شماره موبایل</label><input v-model="figureForm.mobile" class="input" dir="ltr" /></div>
        <div class="field"><label>تلفن ثابت</label><input v-model="figureForm.phone" class="input" dir="ltr" /></div>
        <div class="field"><label>آیدی ایتا</label><input v-model="figureForm.eitaa_id" class="input" dir="ltr" /></div>
        <div class="field"><label>زمان حضور / پاسخگویی</label><input v-model="figureForm.office_hours" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1">
          <CoverImageUploader
            v-model="figureForm.photo_url"
            v-model:pending-file="figurePhotoFile"
            defer-upload
            category="figures"
            :title="figureForm.full_name"
            label="تصویر پرسنلی مسئول (انتخاب فایل مستقیم داخل فرم)"
          />
        </div>
        <div class="field"><label>ترتیب نمایش</label><input v-model.number="figureForm.order" type="number" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>معرفی کوتاه</label><textarea v-model="figureForm.bio" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px">
          <div style="display: flex; gap: 16px">
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="figureForm.is_active" type="checkbox" /> فعال</label>
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="figureForm.show_on_home" type="checkbox" /> نمایش در صفحه اصلی</label>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">ذخیره مشخصات</button>
        </div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>نام</th><th>مسئولیت</th><th>موبایل / تلفن</th><th>حضور</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="f in figures" :key="f.id">
              <td><strong>{{ f.full_name }}</strong></td>
              <td><span class="badge badge-neutral">{{ f.role_title }}</span></td>
              <td dir="ltr" class="tabular">{{ f.mobile || f.phone || '—' }}</td>
              <td>{{ f.office_hours || '—' }}</td>
              <td>
                <div style="display: flex; gap: 6px">
                  <button type="button" class="btn btn-outline btn-sm" @click="editFigure(f)">ویرایش</button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" @click="deleteFigure(f.id)"><Trash2 :size="14" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="!figures.length"><td colspan="5" class="muted" style="text-align: center; padding: 24px">موردی ثبت نشده است.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 2. Youth Programs -->
    <div v-else-if="activeTab === 'youth' && canYouth" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">برنامه‌های بخش ویژه نوجوانان</h2>
          <p class="card-desc">نمایش در صفحه نوجوانان (/youth)</p>
        </div>
        <button type="button" class="btn btn-accent btn-sm" @click="resetYouth(); showYouthForm = !showYouthForm">
          <Plus :size="14" /> {{ showYouthForm ? 'بستن فرم' : 'افزودن برنامه نوجوانان' }}
        </button>
      </div>

      <form v-if="showYouthForm" class="form-grid" style="margin-bottom: 18px" @submit.prevent="saveYouth">
        <div class="field"><label>عنوان برنامه *</label><input v-model="youthForm.title" class="input" required /></div>
        <div class="field"><label>دسته‌بندی *</label><input v-model="youthForm.category" class="input" required /></div>
        <div class="field"><label>زمان برگزاری (تقویم شمسی)</label><PersianDatePicker v-model="youthForm.schedule" enable-time allow-manual-text allow-range placeholder="انتخاب تاریخ/بازه شمسی یا شرح برنامه..." /></div>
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
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات</label><textarea v-model="youthForm.description" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center">
          <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="youthForm.is_active" type="checkbox" /> فعال</label>
          <button type="submit" class="btn btn-primary btn-sm">ذخیره برنامه</button>
        </div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>عنوان</th><th>دسته</th><th>زمان</th><th>مربی</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="y in youthPrograms" :key="y.id">
              <td><strong>{{ y.title }}</strong></td>
              <td><span class="badge badge-neutral">{{ y.category }}</span></td>
              <td>{{ y.schedule || '—' }}</td>
              <td>{{ y.mentor_name || '—' }}</td>
              <td>
                <div style="display: flex; gap: 6px">
                  <button type="button" class="btn btn-outline btn-sm" @click="editYouth(y)">ویرایش</button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" @click="deleteYouth(y.id)"><Trash2 :size="14" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="!youthPrograms.length"><td colspan="5" class="muted" style="text-align: center; padding: 24px">برنامه‌ای ثبت نشده است.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 3. Basij Programs -->
    <div v-else-if="activeTab === 'basij' && canBasij" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">برنامه‌های پایگاه مقاومت بسیج</h2>
          <p class="card-desc">نمایش در صفحه پایگاه بسیج (/basij)</p>
        </div>
        <button type="button" class="btn btn-accent btn-sm" @click="resetBasij(); showBasijForm = !showBasijForm">
          <Plus :size="14" /> {{ showBasijForm ? 'بستن فرم' : 'افزودن برنامه بسیج' }}
        </button>
      </div>

      <form v-if="showBasijForm" class="form-grid" style="margin-bottom: 18px" @submit.prevent="saveBasij">
        <div class="field"><label>عنوان برنامه *</label><input v-model="basijForm.title" class="input" required /></div>
        <div class="field"><label>دسته‌بندی *</label><input v-model="basijForm.category" class="input" required /></div>
        <div class="field"><label>زمان برگزاری (تقویم شمسی)</label><PersianDatePicker v-model="basijForm.schedule" enable-time allow-manual-text allow-range placeholder="انتخاب تاریخ/بازه شمسی یا شرح برنامه..." /></div>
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
            label="تصویر برنامه بسیج (انتخاب فایل مستقیم داخل فرم)"
          />
        </div>
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات</label><textarea v-model="basijForm.description" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center">
          <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="basijForm.is_active" type="checkbox" /> فعال</label>
          <button type="submit" class="btn btn-primary btn-sm">ذخیره برنامه بسیج</button>
        </div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>عنوان</th><th>دسته</th><th>زمان</th><th>مسئول</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="b in basijPrograms" :key="b.id">
              <td><strong>{{ b.title }}</strong></td>
              <td><span class="badge badge-neutral">{{ b.category }}</span></td>
              <td>{{ b.schedule || '—' }}</td>
              <td>{{ b.coordinator_name || '—' }}</td>
              <td>
                <div style="display: flex; gap: 6px">
                  <button type="button" class="btn btn-outline btn-sm" @click="editBasij(b)">ویرایش</button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" @click="deleteBasij(b.id)"><Trash2 :size="14" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="!basijPrograms.length"><td colspan="5" class="muted" style="text-align: center; padding: 24px">برنامه‌ای ثبت نشده است.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 4. Enrollments -->
    <div v-else-if="activeTab === 'enrollments' && canEnrollments" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">اعلام آمادگی‌های ثبت‌شده</h2>
          <p class="card-desc">درخواست‌های عضویت و شرکت در برنامه‌های نوجوانان و بسیج</p>
        </div>
        <button type="button" class="btn btn-accent btn-sm" @click="downloadEnrollmentsExcel">
          <Download :size="14" /> خروجی اکسل (.xlsx)
        </button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>کد پیگیری</th><th>بخش</th><th>برنامه</th><th>نام</th><th>موبایل</th><th>نوع کاربر</th></tr></thead>
          <tbody>
            <tr v-for="e in enrollments" :key="e.id">
              <td dir="ltr" class="tabular"><code>{{ e.tracking_code }}</code></td>
              <td><span class="badge badge-neutral">{{ e.kind === 'youth' ? 'نوجوانان' : 'بسیج' }}</span></td>
              <td><strong>{{ e.program_title }}</strong></td>
              <td>{{ e.full_name }}</td>
              <td dir="ltr" class="tabular">{{ e.mobile }}</td>
              <td><span class="badge badge-blue">{{ e.actor_type === 'user' ? 'عضو' : 'مهمان' }}</span></td>
            </tr>
            <tr v-if="!enrollments.length"><td colspan="6" class="muted" style="text-align: center; padding: 24px">هنوز اعلام آمادگی ثبت نشده است.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 5. Hadiths -->
    <div v-else-if="activeTab === 'hadiths' && canSpiritual" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">کلام نور (حدیث روز)</h2>
          <p class="card-desc">تغییر خودکار در آغاز هر روز یا انتخاب دستی برای نمایش در صفحه اصلی</p>
        </div>
      </div>

      <form class="form-grid" style="margin-bottom: 18px" @submit.prevent="addHadith">
        <div class="field"><label>متن عربی (اختیاری)</label><input v-model="hadithForm.text_ar" class="input" /></div>
        <div class="field"><label>منبع و نام معصوم (ع)</label><input v-model="hadithForm.source" class="input" placeholder="امام علی (ع) — نهج‌البلاغه" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>ترجمه فارسی حدیث *</label><input v-model="hadithForm.text_fa" class="input" required /></div>
        <div><button type="submit" class="btn btn-primary btn-sm"><Plus :size="14" /> افزودن حدیث</button></div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>ترجمه فارسی</th><th>منبع</th><th>انتخاب امروز</th><th>حذف</th></tr></thead>
          <tbody>
            <tr v-for="h in hadiths" :key="h.id">
              <td>
                {{ h.text_fa }}
                <span v-if="h.is_pinned_today" class="badge badge-green" style="margin-right: 6px">فعال امروز</span>
              </td>
              <td>{{ h.source }}</td>
              <td>
                <button type="button" class="btn btn-sm" :class="h.is_pinned_today ? 'btn-accent' : 'btn-outline'" @click="pinHadithToday(h.id)">
                  <Pin :size="13" /> {{ h.is_pinned_today ? 'برداشتن پین' : 'نمایش امروز' }}
                </button>
              </td>
              <td><button type="button" class="btn btn-danger btn-sm btn-icon" @click="removeHadith(h.id)"><Trash2 :size="14" /></button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 6. Devotional Texts -->
    <div v-else-if="activeTab === 'devotionals' && canSpiritual" class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">صحیفه سجادیه، مفاتیح الجنان و نهج‌البلاغه</h2>
          <p class="card-desc">متون نمایشی در صفحه قرآن و کتابخانه معنوی</p>
        </div>
      </div>

      <form class="form-grid" style="margin-bottom: 18px" @submit.prevent="addDevotional">
        <div class="field">
          <label>مجموعه</label>
          <select v-model="devotionalForm.collection" class="select">
            <option value="sahifa">صحیفه سجادیه</option>
            <option value="mafatih">مفاتیح الجنان</option>
            <option value="nahj">نهج‌البلاغه</option>
          </select>
        </div>
        <div class="field"><label>عنوان فراز / دعا *</label><input v-model="devotionalForm.title" class="input" required /></div>
        <div class="field"><label>دسته‌بندی</label><input v-model="devotionalForm.category" class="input" /></div>
        <div class="field"><label>منبع</label><input v-model="devotionalForm.source" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>متن عربی (اختیاری)</label><textarea v-model="devotionalForm.text_ar" class="textarea" rows="2" dir="rtl" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>ترجمه / متن فارسی *</label><textarea v-model="devotionalForm.text_fa" class="textarea" rows="2" required /></div>
        <div><button type="submit" class="btn btn-primary btn-sm"><Plus :size="14" /> افزودن به کتابخانه</button></div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>کتاب</th><th>عنوان</th><th>دسته</th><th>حذف</th></tr></thead>
          <tbody>
            <tr v-for="d in devotionalTexts" :key="d.id">
              <td><span class="badge badge-neutral">{{ collectionLabel(d.collection) }}</span></td>
              <td><strong>{{ d.title }}</strong><div class="muted text-sm">{{ d.source }}</div></td>
              <td>{{ d.category }}</td>
              <td><button type="button" class="btn btn-danger btn-sm btn-icon" @click="removeDevotional(d.id)"><Trash2 :size="14" /></button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </AdminLayout>
</template>
