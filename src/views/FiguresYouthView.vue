<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Download, Pin, Plus, Trash2 } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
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

const showFigureForm = ref(false)
const editingFigureId = ref<string | null>(null)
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

async function loadAll() {
  const tasks: Promise<unknown>[] = []
  if (adminStore.hasPermission('submissions.manage')) {
    tasks.push(AdminApi.getFigures().then((r) => (figures.value = r.items)))
  }
  if (adminStore.hasPermission('youth.manage')) {
    tasks.push(AdminApi.getYouthPrograms().then((r) => (youthPrograms.value = r.items)))
  }
  if (adminStore.hasPermission('basij.manage')) {
    tasks.push(AdminApi.getBasijPrograms().then((r) => (basijPrograms.value = r.items)))
  }
  if (adminStore.hasAnyPermission(['registrations.manage', 'youth.manage', 'basij.manage'])) {
    tasks.push(AdminApi.getProgramEnrollments().then((r) => (enrollments.value = r.items)))
  }
  if (adminStore.hasPermission('posts.manage')) {
    tasks.push(AdminApi.getHadiths().then((r) => (hadiths.value = r.items)))
    tasks.push(AdminApi.getDevotionalTexts().then((r) => (devotionalTexts.value = r.items)))
  }
  await Promise.all(tasks)
}

function resetFigure() {
  editingFigureId.value = null
  figureForm.full_name = ''
  figureForm.role_title = ''
  figureForm.bio = ''
  figureForm.photo_url = ''
  figureForm.phone = ''
  figureForm.mobile = ''
  figureForm.eitaa_id = ''
  figureForm.office_hours = ''
  figureForm.is_active = true
  figureForm.show_on_home = true
  figureForm.order = figures.value.length + 1
}

function editFigure(f: MosqueFigureItem) {
  editingFigureId.value = f.id
  Object.assign(figureForm, f)
  showFigureForm.value = true
}

async function saveFigure() {
  if (editingFigureId.value) {
    await AdminApi.updateFigure(editingFigureId.value, { ...figureForm })
    adminStore.toast('مشخصات مسئول/شخصیت ویرایش شد.', 'success')
  } else {
    await AdminApi.createFigure({ ...figureForm })
    adminStore.toast('شخصیت جدید به لیست اضافه شد.', 'success')
  }
  showFigureForm.value = false
  resetFigure()
  await loadAll()
}

async function deleteFigure(id: string) {
  await AdminApi.deleteFigure(id)
  adminStore.toast('حذف شد.', 'info')
  await loadAll()
}

function resetYouth() {
  editingYouthId.value = null
  youthForm.title = ''
  youthForm.category = 'معرفتی و قرآنی'
  youthForm.description = ''
  youthForm.schedule = ''
  youthForm.mentor_name = ''
  youthForm.badge = 'نوجوانان'
  youthForm.cover_image_url = ''
  youthForm.action_label = 'اعلام آمادگی / ثبت‌نام'
  youthForm.action_url = ''
  youthForm.linked_event_slug = ''
  youthForm.is_active = true
  youthForm.order = youthPrograms.value.length + 1
}

function editYouth(y: YouthProgramItem) {
  editingYouthId.value = y.id
  Object.assign(youthForm, y)
  showYouthForm.value = true
}

async function saveYouth() {
  if (editingYouthId.value) {
    await AdminApi.updateYouthProgram(editingYouthId.value, { ...youthForm })
    adminStore.toast('برنامه نوجوانان ویرایش شد.', 'success')
  } else {
    await AdminApi.createYouthProgram({ ...youthForm })
    adminStore.toast('برنامه جدید نوجوانان اضافه شد.', 'success')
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
  basijForm.title = ''
  basijForm.category = 'حلقه صالحین'
  basijForm.description = ''
  basijForm.schedule = ''
  basijForm.coordinator_name = ''
  basijForm.badge = 'بسیج'
  basijForm.cover_image_url = ''
  basijForm.action_label = 'اعلام آمادگی / عضویت'
  basijForm.action_url = ''
  basijForm.linked_event_slug = ''
  basijForm.is_active = true
  basijForm.order = basijPrograms.value.length + 1
}

function editBasij(b: BasijProgramItem) {
  editingBasijId.value = b.id
  Object.assign(basijForm, b)
  showBasijForm.value = true
}

async function saveBasij() {
  if (editingBasijId.value) {
    await AdminApi.updateBasijProgram(editingBasijId.value, { ...basijForm })
    adminStore.toast('برنامه بسیج ویرایش شد.', 'success')
  } else {
    await AdminApi.createBasijProgram({ ...basijForm })
    adminStore.toast('برنامه جدید بسیج اضافه شد.', 'success')
  }
  showBasijForm.value = false
  resetBasij()
  await loadAll()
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
  adminStore.toast(res.is_pinned_today ? 'این حدیث برای امروز انتخاب شد.' : 'انتخاب دستی برداشته شد (انتخاب خودکار روزانه).', 'success')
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
    <h1 style="margin-top: 0">مدیریت مسئولین مسجد، بخش نوجوانان، پایگاه بسیج و کلام نور</h1>

    <!-- 1. Mosque Figures -->
    <div v-if="adminStore.hasPermission('submissions.manage')" class="card" style="margin-bottom: 20px">
      <div class="sec-head">
        <div>
          <h3 style="margin: 0">۱. امام جماعت، هیئت امنا و شخصیت‌های شاخص مسجد ({{ figures.length }})</h3>
          <p class="muted" style="margin: 2px 0 0">نمایش در صفحه اصلی و بخش ارتباط با مسجد برای تماس و هماهنگی</p>
        </div>
        <button class="btn btn-accent btn-sm" @click="resetFigure(); showFigureForm = !showFigureForm">
          <Plus :size="14" /> {{ showFigureForm ? 'بستن' : 'افزودن شخصیت' }}
        </button>
      </div>

      <form v-if="showFigureForm" class="grid-form" @submit.prevent="saveFigure">
        <div class="field"><label>نام و عنوان *</label><input v-model="figureForm.full_name" class="input" required /></div>
        <div class="field"><label>مسئولیت / سمت *</label><input v-model="figureForm.role_title" class="input" required placeholder="مثلاً امام جماعت" /></div>
        <div class="field"><label>شماره موبایل</label><input v-model="figureForm.mobile" class="input" dir="ltr" /></div>
        <div class="field"><label>تلفن ثابت</label><input v-model="figureForm.phone" class="input" dir="ltr" /></div>
        <div class="field"><label>آیدی ایتا (اختیاری)</label><input v-model="figureForm.eitaa_id" class="input" dir="ltr" /></div>
        <div class="field"><label>زمان حضور / پاسخگویی</label><input v-model="figureForm.office_hours" class="input" /></div>
        <div class="field"><label>لینک تصویر (از رسانه)</label><input v-model="figureForm.photo_url" class="input" dir="ltr" /></div>
        <div class="field"><label>ترتیب نمایش</label><input v-model.number="figureForm.order" type="number" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>معرفی کوتاه</label><textarea v-model="figureForm.bio" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; gap: 14px">
          <label><input v-model="figureForm.is_active" type="checkbox" /> فعال</label>
          <label><input v-model="figureForm.show_on_home" type="checkbox" /> نمایش در صفحه اصلی</label>
        </div>
        <div><button type="submit" class="btn btn-primary">ذخیره</button></div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>نام</th><th>مسئولیت</th><th>موبایل / تلفن</th><th>حضور</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="f in figures" :key="f.id">
              <td><strong>{{ f.full_name }}</strong></td>
              <td><span class="badge">{{ f.role_title }}</span></td>
              <td dir="ltr">{{ f.mobile || f.phone || '—' }}</td>
              <td>{{ f.office_hours || '—' }}</td>
              <td style="display: flex; gap: 6px">
                <button class="btn btn-outline btn-sm" @click="editFigure(f)">ویرایش</button>
                <button class="btn btn-danger btn-sm" @click="deleteFigure(f.id)"><Trash2 :size="14" /></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 2. Youth Hub Programs -->
    <div v-if="adminStore.hasPermission('youth.manage')" class="card" style="margin-bottom: 20px">
      <div class="sec-head">
        <div>
          <h3 style="margin: 0">۲. برنامه‌های بخش ویژه نوجوانان ({{ youthPrograms.length }})</h3>
          <p class="muted" style="margin: 2px 0 0">نمایش در دکمه «نوجوانان» بالای سایت (/youth)</p>
        </div>
        <button class="btn btn-accent btn-sm" @click="resetYouth(); showYouthForm = !showYouthForm">
          <Plus :size="14" /> {{ showYouthForm ? 'بستن' : 'افزودن برنامه نوجوانان' }}
        </button>
      </div>

      <form v-if="showYouthForm" class="grid-form" @submit.prevent="saveYouth">
        <div class="field"><label>عنوان برنامه *</label><input v-model="youthForm.title" class="input" required /></div>
        <div class="field"><label>دسته‌بندی *</label><input v-model="youthForm.category" class="input" required /></div>
        <div class="field"><label>زمان برگزاری</label><input v-model="youthForm.schedule" class="input" /></div>
        <div class="field"><label>نام مربی / مسئول</label><input v-model="youthForm.mentor_name" class="input" /></div>
        <div class="field"><label>برچسب کارت</label><input v-model="youthForm.badge" class="input" /></div>
        <div class="field"><label>اسلاگ رویداد مرتبط (اختیاری)</label><input v-model="youthForm.linked_event_slug" class="input" dir="ltr" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات</label><textarea v-model="youthForm.description" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; gap: 14px">
          <label><input v-model="youthForm.is_active" type="checkbox" /> فعال</label>
        </div>
        <div><button type="submit" class="btn btn-primary">ذخیره برنامه</button></div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>عنوان</th><th>دسته</th><th>زمان</th><th>مسئول</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="y in youthPrograms" :key="y.id">
              <td><strong>{{ y.title }}</strong></td>
              <td><span class="badge">{{ y.category }}</span></td>
              <td>{{ y.schedule || '—' }}</td>
              <td>{{ y.mentor_name || '—' }}</td>
              <td style="display: flex; gap: 6px">
                <button class="btn btn-outline btn-sm" @click="editYouth(y)">ویرایش</button>
                <button class="btn btn-danger btn-sm" @click="deleteYouth(y.id)"><Trash2 :size="14" /></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 3. Basij Hub Programs -->
    <div v-if="adminStore.hasPermission('basij.manage')" class="card" style="margin-bottom: 20px">
      <div class="sec-head">
        <div>
          <h3 style="margin: 0">۳. برنامه‌های پایگاه مقاومت بسیج مسجد ({{ basijPrograms.length }})</h3>
          <p class="muted" style="margin: 2px 0 0">نمایش در دکمه «بسیج» بالای سایت (/basij)</p>
        </div>
        <button class="btn btn-accent btn-sm" @click="resetBasij(); showBasijForm = !showBasijForm">
          <Plus :size="14" /> {{ showBasijForm ? 'بستن' : 'افزودن برنامه بسیج' }}
        </button>
      </div>

      <form v-if="showBasijForm" class="grid-form" @submit.prevent="saveBasij">
        <div class="field"><label>عنوان برنامه *</label><input v-model="basijForm.title" class="input" required /></div>
        <div class="field"><label>دسته‌بندی *</label><input v-model="basijForm.category" class="input" required placeholder="حلقه صالحین / جهادی / ورزشی / علمی" /></div>
        <div class="field"><label>زمان برگزاری</label><input v-model="basijForm.schedule" class="input" /></div>
        <div class="field"><label>مسئول / سرگروه</label><input v-model="basijForm.coordinator_name" class="input" /></div>
        <div class="field"><label>برچسب کارت</label><input v-model="basijForm.badge" class="input" /></div>
        <div class="field"><label>اسلاگ رویداد مرتبط (اختیاری)</label><input v-model="basijForm.linked_event_slug" class="input" dir="ltr" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات</label><textarea v-model="basijForm.description" class="textarea" rows="2" /></div>
        <div style="grid-column: 1 / -1; display: flex; gap: 14px">
          <label><input v-model="basijForm.is_active" type="checkbox" /> فعال</label>
        </div>
        <div><button type="submit" class="btn btn-primary">ذخیره برنامه بسیج</button></div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>عنوان</th><th>دسته</th><th>زمان</th><th>مسئول</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="b in basijPrograms" :key="b.id">
              <td><strong>{{ b.title }}</strong></td>
              <td><span class="badge">{{ b.category }}</span></td>
              <td>{{ b.schedule || '—' }}</td>
              <td>{{ b.coordinator_name || '—' }}</td>
              <td style="display: flex; gap: 6px">
                <button class="btn btn-outline btn-sm" @click="editBasij(b)">ویرایش</button>
                <button class="btn btn-danger btn-sm" @click="deleteBasij(b.id)"><Trash2 :size="14" /></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 4. Program Enrollments -->
    <div v-if="adminStore.hasAnyPermission(['registrations.manage', 'youth.manage', 'basij.manage'])" class="card table-wrap" style="margin-bottom: 20px">
      <div class="sec-head">
        <h3 style="margin: 0">۴. اعلام آمادگی‌های ثبت‌شده برای نوجوانان و بسیج ({{ enrollments.length }})</h3>
        <button class="btn btn-outline btn-sm" @click="downloadEnrollmentsExcel"><Download :size="14" /> خروجی اکسل (.xlsx)</button>
      </div>
      <table>
        <thead><tr><th>کد پیگیری</th><th>بخش</th><th>برنامه</th><th>نام</th><th>موبایل</th><th>نوع کاربر</th></tr></thead>
        <tbody>
          <tr v-for="e in enrollments" :key="e.id">
            <td dir="ltr">{{ e.tracking_code }}</td>
            <td><span class="badge">{{ e.kind === 'youth' ? 'نوجوانان' : 'بسیج' }}</span></td>
            <td>{{ e.program_title }}</td>
            <td>{{ e.full_name }}</td>
            <td dir="ltr">{{ e.mobile }}</td>
            <td><span class="badge badge-blue">{{ e.actor_type === 'user' ? 'عضو' : 'مهمان' }}</span></td>
          </tr>
          <tr v-if="!enrollments.length"><td colspan="6" class="muted">هنوز اعلام آمادگی ثبت نشده است.</td></tr>
        </tbody>
      </table>
    </div>

    <!-- 5. Daily Hadiths -->
    <div v-if="adminStore.hasPermission('posts.manage')" class="card" style="margin-bottom: 20px">
      <h3 style="margin-top: 0">۵. کلام نور (حدیث روز — تغییر خودکار در آغاز هر روز یا انتخاب دستی مدیر)</h3>
      <form class="grid-form" style="margin-bottom: 14px" @submit.prevent="addHadith">
        <div class="field"><label>متن عربی (اختیاری)</label><input v-model="hadithForm.text_ar" class="input" /></div>
        <div class="field"><label>منبع و نام معصوم (ع)</label><input v-model="hadithForm.source" class="input" placeholder="امام علی (ع) — نهج‌البلاغه" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>ترجمه فارسی حدیث *</label><input v-model="hadithForm.text_fa" class="input" required /></div>
        <div><button type="submit" class="btn btn-primary btn-sm">افزودن حدیث</button></div>
      </form>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ترجمه فارسی</th><th>منبع</th><th>انتخاب امروز</th><th>حذف</th></tr></thead>
          <tbody>
            <tr v-for="h in hadiths" :key="h.id">
              <td>
                {{ h.text_fa }}
                <span v-if="h.is_pinned_today" class="badge badge-green" style="margin-right: 6px">تنظیم‌شده برای امروز</span>
              </td>
              <td>{{ h.source }}</td>
              <td>
                <button class="btn btn-sm" :class="h.is_pinned_today ? 'btn-accent' : 'btn-outline'" @click="pinHadithToday(h.id)">
                  <Pin :size="13" /> {{ h.is_pinned_today ? 'برداشتن پین' : 'نمایش امروز' }}
                </button>
              </td>
              <td><button class="btn btn-danger btn-sm" @click="removeHadith(h.id)"><Trash2 :size="14" /></button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 6. Devotional Texts -->
    <div v-if="adminStore.hasPermission('posts.manage')" class="card">
      <h3 style="margin-top: 0">۶. صحیفه سجادیه، مفاتیح الجنان و نهج‌البلاغه ({{ devotionalTexts.length }})</h3>
      <form class="grid-form" style="margin-bottom: 14px" @submit.prevent="addDevotional">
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
        <div><button type="submit" class="btn btn-primary btn-sm"><Plus :size="14" /> افزودن به بخش قرآن و ادعیه</button></div>
      </form>
      <div class="table-wrap">
        <table>
          <thead><tr><th>کتاب</th><th>عنوان</th><th>دسته</th><th>حذف</th></tr></thead>
          <tbody>
            <tr v-for="d in devotionalTexts" :key="d.id">
              <td><span class="badge">{{ collectionLabel(d.collection) }}</span></td>
              <td><strong>{{ d.title }}</strong><div class="muted" style="font-size: 0.78rem">{{ d.source }}</div></td>
              <td>{{ d.category }}</td>
              <td><button class="btn btn-danger btn-sm" @click="removeDevotional(d.id)"><Trash2 :size="14" /></button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </AdminLayout>
</template>

<style scoped>
.sec-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
.grid-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin-bottom: 16px; }
</style>
