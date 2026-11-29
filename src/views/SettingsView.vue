<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { CreditCard, Globe, LayoutGrid, Palette, Phone, Plus, Save, Trash2, Users } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import CoverImageUploader from '../components/CoverImageUploader.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { SiteSettings } from '../types'
import { resolveCoverUpload } from '../utils/uploadHelper'

const settings = ref<SiteSettings | null>(null)
const saving = ref(false)
const activeTab = ref<'brand' | 'nav' | 'home' | 'payments' | 'contact' | 'forms'>('brand')
const logoFile = ref<File | null>(null)
const heroImageFile = ref<File | null>(null)
const faviconFile = ref<File | null>(null)

onMounted(async () => {
  settings.value = await AdminApi.getSettings()
})

function addNavLink() {
  if (!settings.value) return
  settings.value.navigation_links.push({
    id: `nav_${Date.now()}`,
    label: 'لینک جدید',
    path: '/news',
    visible: true,
    open_new_tab: false,
    order: settings.value.navigation_links.length + 1,
  })
}

function addCampaignCategory() {
  if (!settings.value) return
  settings.value.campaign_categories.push({
    id: `cat_${Date.now()}`,
    label: 'دسته جدید',
    order: settings.value.campaign_categories.length + 1,
  })
}

function addHeaderHighlight() {
  if (!settings.value) return
  settings.value.header_highlights.push({
    id: `hl_${Date.now()}`,
    title: 'اعلامیه مهم',
    url: '/events',
    badge: 'فوری',
    enabled: true,
  })
}

function addJoinField(kind: 'youth_join_fields' | 'basij_join_fields') {
  if (!settings.value) return
  settings.value[kind].push({
    name: `${kind === 'youth_join_fields' ? 'y' : 'b'}_${Date.now()}`,
    label: 'فیلد جدید',
    field_type: 'text',
    required: false,
    options: [],
    placeholder: '',
  })
}

async function saveSettings() {
  if (!settings.value) return
  saving.value = true
  try {
    settings.value.logo_url = await resolveCoverUpload(settings.value.logo_url, logoFile.value, 'banner', 'لوگو سایت')
    settings.value.theme.hero_image_url = await resolveCoverUpload(
      settings.value.theme.hero_image_url,
      heroImageFile.value,
      'banner',
      'بنر اصلی سایت',
    )
    settings.value.favicon_url = await resolveCoverUpload(
      settings.value.favicon_url,
      faviconFile.value,
      'banner',
      'فاوآیکون سایت',
    )
    logoFile.value = null
    heroImageFile.value = null
    faviconFile.value = null
    settings.value = await AdminApi.updateSettings(settings.value)
    adminStore.toast('تنظیمات وب‌سایت با موفقیت ذخیره و اعمال شد.', 'success')
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات', 'error')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">تنظیمات و چیدمان پویا وب‌سایت</h1>
        <p class="page-subtitle">کنترل ظاهر، منوها، بخش‌های صفحه اصلی، درگاه پرداخت، پیامک و فرم‌های عضویت بدون کدنویسی</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" :disabled="saving || !settings" @click="saveSettings">
          <Save :size="16" />
          <span>{{ saving ? 'در حال ذخیره...' : 'ذخیره کل تغییرات' }}</span>
        </button>
      </div>
    </div>

    <div class="seg-tabs" role="tablist">
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'brand' }" @click="activeTab = 'brand'">
        <Palette :size="15" /><span>هویت و بنر اصلی</span>
      </button>
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'nav' }" @click="activeTab = 'nav'">
        <Globe :size="15" /><span>هدر و منوی ناوبری</span>
      </button>
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'home' }" @click="activeTab = 'home'">
        <LayoutGrid :size="15" /><span>صفحه اصلی و دسته‌ها</span>
      </button>
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'payments' }" @click="activeTab = 'payments'">
        <CreditCard :size="15" /><span>پرداخت و پیامک</span>
      </button>
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'contact' }" @click="activeTab = 'contact'">
        <Phone :size="15" /><span>تماس، قرآن و تشکل‌ها</span>
      </button>
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'forms' }" @click="activeTab = 'forms'">
        <Users :size="15" /><span>فرم‌های عضویت</span>
      </button>
    </div>

    <div v-if="!settings" class="card">
      <div class="skeleton" style="height: 260px" />
    </div>

    <template v-else>
      <!-- Tab 1: Brand & Hero -->
      <div v-if="activeTab === 'brand'" class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">هویت بصری و بنر اصلی (Hero)</h2>
            <p class="card-desc">عنوان، رنگ‌بندی سازمانی، تصویر بنر و نوار اطلاعیه بالای سایت</p>
          </div>
        </div>
        <div class="grid-2">
          <div class="field"><label>نام سایت</label><input v-model="settings.site_name" class="input" /></div>
          <div class="field"><label>شعار / زیرعنوان</label><input v-model="settings.site_subtitle" class="input" /></div>
          <div class="field"><label>رنگ اصلی (Primary)</label><input v-model="settings.theme.primary_color" type="color" class="input" style="height: 42px; padding: 4px" /></div>
          <div class="field"><label>رنگ تاکیدی (Accent)</label><input v-model="settings.theme.accent_color" type="color" class="input" style="height: 42px; padding: 4px" /></div>
          <div class="field"><label>عنوان بنر اصلی</label><input v-model="settings.theme.hero_title" class="input" /></div>
          <div class="field"><label>توضیح بنر اصلی</label><input v-model="settings.theme.hero_subtitle" class="input" /></div>
          <div class="field">
            <CoverImageUploader
              v-model="settings.logo_url"
              v-model:pending-file="logoFile"
              defer-upload
              category="banner"
              title="لوگوی مسجد"
              label="تصویر لوگو (انتخاب فایل مستقیم)"
            />
          </div>
          <div class="field">
            <CoverImageUploader
              v-model="settings.theme.hero_image_url"
              v-model:pending-file="heroImageFile"
              defer-upload
              category="banner"
              title="بنر صفحه اصلی"
              label="تصویر بنر Hero (انتخاب فایل مستقیم)"
            />
          </div>
          <div class="field" style="grid-column: 1 / -1">
            <CoverImageUploader
              v-model="settings.favicon_url"
              v-model:pending-file="faviconFile"
              defer-upload
              category="banner"
              title="فاوآیکون سایت"
              label="آیکون تب مرورگر / Favicon (انتخاب فایل مستقیم)"
            />
          </div>
          <div class="field"><label>متن نوار اطلاعیه بالای سایت</label><input v-model="settings.theme.announcement_text" class="input" /></div>
          <div class="field"><label>لینک نوار اطلاعیه</label><input v-model="settings.theme.announcement_link" class="input" dir="ltr" /></div>
        </div>
        <label style="display: inline-flex; align-items: center; gap: 8px; margin-top: 14px; font-size: 0.88rem">
          <input v-model="settings.theme.announcement_enabled" type="checkbox" />
          <span>نمایش نوار اطلاعیه بالای سایت</span>
        </label>
      </div>

      <!-- Tab 2: Header & Nav -->
      <div v-else-if="activeTab === 'nav'" class="settings-stack">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">آیتم‌های ویژه هدر اصلی</h2>
              <p class="card-desc">خبرها و رویدادهای تیک‌خورده نیز به صورت خودکار در این نوار نمایش داده می‌شوند.</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm" @click="addHeaderHighlight"><Plus :size="14" /> افزودن آیتم</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>برچسب</th><th>عنوان</th><th>مسیر یا لینک</th><th>فعال</th><th>حذف</th></tr></thead>
              <tbody>
                <tr v-for="(hl, idx) in settings.header_highlights" :key="hl.id">
                  <td><input v-model="hl.badge" class="input" style="width: 110px" /></td>
                  <td><input v-model="hl.title" class="input" /></td>
                  <td><input v-model="hl.url" class="input" dir="ltr" /></td>
                  <td><input v-model="hl.enabled" type="checkbox" /></td>
                  <td><button type="button" class="btn btn-danger btn-sm btn-icon" @click="settings.header_highlights.splice(idx, 1)"><Trash2 :size="14" /></button></td>
                </tr>
                <tr v-if="!settings.header_highlights.length"><td colspan="5" class="muted" style="text-align: center; padding: 20px">آیتم دستی تعریف نشده است.</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">منوی ناوبری اصلی سایت</h2>
            <button type="button" class="btn btn-outline btn-sm" @click="addNavLink"><Plus :size="14" /> افزودن لینک</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>عنوان منو</th><th>مسیر یا لینک</th><th>ترتیب</th><th>نمایش</th><th>تب جدید</th><th>حذف</th></tr></thead>
              <tbody>
                <tr v-for="(nav, idx) in settings.navigation_links" :key="nav.id">
                  <td><input v-model="nav.label" class="input" /></td>
                  <td><input v-model="nav.path" class="input" dir="ltr" /></td>
                  <td><input v-model.number="nav.order" type="number" class="input" style="width: 72px" /></td>
                  <td><input v-model="nav.visible" type="checkbox" /></td>
                  <td><input v-model="nav.open_new_tab" type="checkbox" /></td>
                  <td><button type="button" class="btn btn-danger btn-sm btn-icon" @click="settings.navigation_links.splice(idx, 1)"><Trash2 :size="14" /></button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Tab 3: Home Sections & Categories -->
      <div v-else-if="activeTab === 'home'" class="settings-stack">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">چیدمان بخش‌های صفحه اصلی</h2>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>نوع بخش</th><th>عنوان نمایشی</th><th>زیرعنوان</th><th>تعداد آیتم</th><th>ترتیب</th><th>فعال</th></tr></thead>
              <tbody>
                <tr v-for="sec in settings.home_sections" :key="sec.id">
                  <td><span class="badge badge-neutral" dir="ltr">{{ sec.type }}</span></td>
                  <td><input v-model="sec.title" class="input" /></td>
                  <td><input v-model="sec.subtitle" class="input" /></td>
                  <td><input v-model.number="sec.limit" type="number" min="1" max="12" class="input" style="width: 76px" /></td>
                  <td><input v-model.number="sec.order" type="number" class="input" style="width: 72px" /></td>
                  <td><input v-model="sec.enabled" type="checkbox" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">دسته‌بندی‌های فارسی پویش‌ها و نذورات</h2>
            <button type="button" class="btn btn-outline btn-sm" @click="addCampaignCategory"><Plus :size="14" /> افزودن دسته‌بندی</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>نام دسته‌بندی</th><th>ترتیب</th><th>حذف</th></tr></thead>
              <tbody>
                <tr v-for="(cat, idx) in settings.campaign_categories" :key="cat.id">
                  <td><input v-model="cat.label" class="input" /></td>
                  <td><input v-model.number="cat.order" type="number" class="input" style="width: 80px" /></td>
                  <td><button type="button" class="btn btn-danger btn-sm btn-icon" @click="settings.campaign_categories.splice(idx, 1)"><Trash2 :size="14" /></button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Tab 4: Payments & SMS -->
      <div v-else-if="activeTab === 'payments'" class="card">
        <div class="card-header">
          <h2 class="card-title">پرداخت کارت به کارت، درگاه بانکی، پیامک و دسترسی مهمان‌ها</h2>
        </div>
        <div class="check-grid">
          <label><input v-model="settings.features.enable_card_transfer" type="checkbox" /> فعال‌سازی کارت به کارت با آپلود فیش</label>
          <label><input v-model="settings.features.enable_direct_gateway" type="checkbox" /> فعال‌سازی درگاه مستقیم بانکی</label>
          <label><input v-model="settings.features.allow_guest_event_registration" type="checkbox" /> ثبت‌نام مهمان در رویدادهای آزاد</label>
          <label><input v-model="settings.features.allow_guest_donations" type="checkbox" /> پرداخت نذورات توسط مهمان</label>
          <label><input v-model="settings.features.allow_guest_submissions" type="checkbox" /> ارسال پیام و درخواست توسط مهمان</label>
          <label><input v-model="settings.features.enable_otp_login" type="checkbox" /> ورود با کد یک‌بارمصرف (OTP)</label>
          <label><input v-model="settings.features.enable_user_registration" type="checkbox" /> امکان ثبت‌نام کاربر جدید</label>
        </div>
        <div class="grid-2" style="margin-top: 18px">
          <div class="field"><label>شماره کارت واریز</label><input v-model="settings.features.card_number" class="input" dir="ltr" /></div>
          <div class="field"><label>به نام صاحب کارت</label><input v-model="settings.features.card_holder_name" class="input" /></div>
          <div class="field">
            <label>درگاه پرداخت فعال</label>
            <select v-model="settings.features.active_payment_gateway" class="select">
              <option value="sandbox">درگاه تست داخلی (Sandbox)</option>
              <option value="zarinpal">زرین‌پال (Zarinpal)</option>
              <option value="zibal">زیبال (Zibal)</option>
            </select>
          </div>
          <div class="field"><label>پیام وضعیت درگاه مستقیم</label><input v-model="settings.features.direct_gateway_note" class="input" /></div>
          <div class="field">
            <label>پنل پیامک OTP</label>
            <select v-model="settings.features.sms_provider" class="select">
              <option value="sandbox">حالت آزمایشی (کد ثابت 1234)</option>
              <option value="ippanel">IPPanel</option>
            </select>
          </div>
          <div v-if="settings.features.sms_provider === 'ippanel'" class="field"><label>کلید API پیامک</label><input v-model="settings.features.sms_api_key" class="input" dir="ltr" /></div>
          <div v-if="settings.features.sms_provider === 'ippanel'" class="field"><label>کد الگو (Pattern Code)</label><input v-model="settings.features.sms_pattern_code" class="input" dir="ltr" /></div>
          <div v-if="settings.features.sms_provider === 'ippanel'" class="field"><label>شماره فرستنده</label><input v-model="settings.features.sms_originator" class="input" dir="ltr" /></div>
        </div>
      </div>

      <!-- Tab 5: Contact, Quran, Youth & Basij -->
      <div v-else-if="activeTab === 'contact'" class="card">
        <div class="card-header">
          <h2 class="card-title">اطلاعات تماس، ایتا، قرآن کریم و بخش‌های ویژه</h2>
        </div>
        <div class="grid-2">
          <div class="field"><label>آدرس مسجد</label><input v-model="settings.contact.address" class="input" /></div>
          <div class="field"><label>تلفن ثابت</label><input v-model="settings.contact.phone" class="input" dir="ltr" /></div>
          <div class="field"><label>شماره موبایل ارتباطی</label><input v-model="settings.contact.mobile" class="input" dir="ltr" /></div>
          <div class="field"><label>ایمیل</label><input v-model="settings.contact.email" class="input" dir="ltr" /></div>
          <div class="field"><label>لینک کانال ایتا</label><input v-model="settings.contact.eitaa_channel_url" class="input" dir="ltr" /></div>
          <div class="field"><label>متن کپی‌رایت فوتر</label><input v-model="settings.contact.footer_text" class="input" /></div>
          <div class="field"><label>عنوان بخش نوجوانان</label><input v-model="settings.features.youth_title" class="input" /></div>
          <div class="field"><label>بازه سنی نوجوانان</label><input v-model="settings.features.youth_age_range" class="input" /></div>
          <div class="field" style="grid-column: 1 / -1"><label>توضیح صفحه نوجوانان</label><input v-model="settings.features.youth_subtitle" class="input" /></div>
          <div class="field"><label>عنوان بخش بسیج</label><input v-model="settings.features.basij_title" class="input" /></div>
          <div class="field"><label>توضیح صفحه بسیج</label><input v-model="settings.features.basij_subtitle" class="input" /></div>
          <div class="field">
            <label>ترجمه پیش‌فرض قرآن</label>
            <select v-model="settings.features.quran_translation" class="select">
              <option value="fa.makarem">آیت‌الله مکارم شیرازی</option>
              <option value="fa.ansarian">استاد حسین انصاریان</option>
            </select>
          </div>
          <div class="field"><label>سوره پیش‌فرض قرآن (۱ تا ۱۱۴)</label><input v-model.number="settings.features.quran_default_surah" type="number" min="1" max="114" class="input" /></div>
          <div class="field"><label>عنوان صلوات‌شمار</label><input v-model="settings.features.zikr_title" class="input" /></div>
          <div class="field"><label>هدف عددی صلوات</label><input v-model.number="settings.features.zikr_goal" type="number" class="input" /></div>
          <div class="field" style="grid-column: 1 / -1"><label>متن ذکر</label><input v-model="settings.features.zikr_phrase" class="input" /></div>
        </div>
        <div class="check-grid" style="margin-top: 16px">
          <label><input v-model="settings.features.quran_enabled" type="checkbox" /> فعال‌سازی بخش قرآن آنلاین</label>
          <label><input v-model="settings.features.quran_show_audio" type="checkbox" /> نمایش صوت تلاوت آیات قرآن</label>
          <label><input v-model="settings.features.youth_enabled" type="checkbox" /> فعال‌سازی بخش نوجوانان</label>
          <label><input v-model="settings.features.basij_enabled" type="checkbox" /> فعال‌سازی بخش بسیج</label>
        </div>
      </div>

      <!-- Tab 6: Optional Join Forms -->
      <div v-else class="card">
        <div class="card-header">
          <h2 class="card-title">فیلدهای فرم عضویت اختیاری در نوجوانان و بسیج</h2>
        </div>
        <div class="grid-2">
          <div>
            <div class="sub-head">
              <strong>فیلدهای عضویت نوجوانان</strong>
              <button type="button" class="btn btn-outline btn-sm" @click="addJoinField('youth_join_fields')"><Plus :size="14" /> افزودن فیلد</button>
            </div>
            <div v-for="(f, idx) in settings.youth_join_fields" :key="f.name" class="join-field-row">
              <input v-model="f.label" class="input" placeholder="عنوان فیلد" />
              <select v-model="f.field_type" class="select">
                <option value="text">متنی</option>
                <option value="number">عددی</option>
                <option value="date">تاریخ شمسی (تقویم)</option>
                <option value="date_range">بازه تاریخ شمسی (تقویم)</option>
                <option value="select">لیست کشویی</option>
                <option value="textarea">متن بلند</option>
              </select>
              <button type="button" class="btn btn-danger btn-sm btn-icon" @click="settings.youth_join_fields.splice(idx, 1)"><Trash2 :size="14" /></button>
            </div>
          </div>

          <div>
            <div class="sub-head">
              <strong>فیلدهای عضویت بسیج</strong>
              <button type="button" class="btn btn-outline btn-sm" @click="addJoinField('basij_join_fields')"><Plus :size="14" /> افزودن فیلد</button>
            </div>
            <div v-for="(f, idx) in settings.basij_join_fields" :key="f.name" class="join-field-row">
              <input v-model="f.label" class="input" placeholder="عنوان فیلد" />
              <select v-model="f.field_type" class="select">
                <option value="text">متنی</option>
                <option value="number">عددی</option>
                <option value="date">تاریخ شمسی (تقویم)</option>
                <option value="date_range">بازه تاریخ شمسی (تقویم)</option>
                <option value="select">لیست کشویی</option>
                <option value="textarea">متن بلند</option>
              </select>
              <button type="button" class="btn btn-danger btn-sm btn-icon" @click="settings.basij_join_fields.splice(idx, 1)"><Trash2 :size="14" /></button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </AdminLayout>
</template>

<style scoped>
.settings-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.check-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: 12px;
  font-size: 0.87rem;
}

.check-grid label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-subtle);
  cursor: pointer;
}

.sub-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.join-field-row {
  display: grid;
  grid-template-columns: 1.4fr 1fr auto;
  gap: 8px;
  margin-bottom: 8px;
  align-items: center;
}

@media (max-width: 640px) {
  .join-field-row {
    grid-template-columns: 1fr;
  }
}
</style>
