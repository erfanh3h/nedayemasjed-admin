<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Plus, Save, Trash2 } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { SiteSettings } from '../types'

const settings = ref<SiteSettings | null>(null)
const saving = ref(false)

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
    settings.value = await AdminApi.updateSettings(settings.value)
    adminStore.toast('تنظیمات وب‌سایت با موفقیت ذخیره و در سایت اعمال شد.', 'success')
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
        <h1 style="margin: 0">مدیریت پویا و بدون کد وب‌سایت</h1>
        <p class="muted" style="margin: 4px 0 0">تنظیمات ظاهر، منوها، بخش‌های صفحه اصلی، دسته‌بندی پویش‌ها، هدر ویژه و درگاه پرداخت</p>
      </div>
      <button class="btn btn-accent" :disabled="saving" @click="saveSettings">
        <Save :size="16" /> {{ saving ? 'در حال ذخیره...' : 'ذخیره کل تغییرات' }}
      </button>
    </div>

    <div v-if="!settings" class="card">در حال بارگذاری...</div>

    <div v-else class="settings-stack">
      <div class="card">
        <h3 style="margin-top: 0">۱. هویت بصری و بنر اصلی (Hero)</h3>
        <div class="grid-2">
          <div class="field"><label>نام سایت</label><input v-model="settings.site_name" class="input" /></div>
          <div class="field"><label>شعار / زیرعنوان</label><input v-model="settings.site_subtitle" class="input" /></div>
          <div class="field"><label>رنگ اصلی (Primary)</label><input v-model="settings.theme.primary_color" type="color" class="input" style="height: 42px" /></div>
          <div class="field"><label>رنگ تاکیدی (Accent)</label><input v-model="settings.theme.accent_color" type="color" class="input" style="height: 42px" /></div>
          <div class="field"><label>عنوان بنر اصلی</label><input v-model="settings.theme.hero_title" class="input" /></div>
          <div class="field"><label>توضیح بنر اصلی</label><input v-model="settings.theme.hero_subtitle" class="input" /></div>
          <div class="field"><label>لینک تصویر لوگو (از رسانه)</label><input v-model="settings.logo_url" class="input" dir="ltr" /></div>
          <div class="field"><label>لینک تصویر بنر Hero</label><input v-model="settings.theme.hero_image_url" class="input" dir="ltr" /></div>
        </div>
        <div class="grid-2" style="margin-top: 12px">
          <div class="field"><label>متن نوار اطلاعیه بالای سایت</label><input v-model="settings.theme.announcement_text" class="input" /></div>
          <div class="field"><label>لینک نوار اطلاعیه</label><input v-model="settings.theme.announcement_link" class="input" dir="ltr" /></div>
        </div>
        <label style="display: flex; align-items: center; gap: 8px; margin-top: 10px">
          <input v-model="settings.theme.announcement_enabled" type="checkbox" />
          <span>نمایش نوار اطلاعیه بالای سایت</span>
        </label>
      </div>

      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px">
          <div>
            <h3 style="margin: 0">۲. آیتم‌های مهم در هدر اصلی سایت</h3>
            <p class="muted" style="margin: 2px 0 0">علاوه بر لینک‌های زیر، هر خبر، رویداد یا پویشی که تیک «نمایش در هدر» داشته باشد نیز خودکار در نوار ویژه هدر نمایش داده می‌شود.</p>
          </div>
          <button class="btn btn-outline btn-sm" @click="addHeaderHighlight"><Plus :size="14" /> افزودن آیتم</button>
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
                <td><button class="btn btn-danger btn-sm" @click="settings.header_highlights.splice(idx, 1)"><Trash2 :size="14" /></button></td>
              </tr>
              <tr v-if="!settings.header_highlights.length">
                <td colspan="5" class="muted">آیتم دستی تعریف نشده است (از تیک «نمایش در هدر» در بخش رویدادها/اخبار استفاده کنید یا اینجا اضافه نمایید).</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px">
          <h3 style="margin: 0">۳. دسته‌بندی‌های فارسی پویش‌ها و نذورات</h3>
          <button class="btn btn-outline btn-sm" @click="addCampaignCategory"><Plus :size="14" /> افزودن دسته‌بندی</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>نام فارسی دسته‌بندی</th><th>ترتیب</th><th>حذف</th></tr></thead>
            <tbody>
              <tr v-for="(cat, idx) in settings.campaign_categories" :key="cat.id">
                <td><input v-model="cat.label" class="input" /></td>
                <td><input v-model.number="cat.order" type="number" class="input" style="width: 80px" /></td>
                <td><button class="btn btn-danger btn-sm" @click="settings.campaign_categories.splice(idx, 1)"><Trash2 :size="14" /></button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-top: 0">۴. چیدمان و نمایش بخش‌های صفحه اصلی</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>بخش</th><th>عنوان نمایشی</th><th>زیرعنوان</th><th>تعداد آیتم</th><th>ترتیب</th><th>فعال</th></tr>
            </thead>
            <tbody>
              <tr v-for="sec in settings.home_sections" :key="sec.id">
                <td><span class="badge">{{ sec.type }}</span></td>
                <td><input v-model="sec.title" class="input" /></td>
                <td><input v-model="sec.subtitle" class="input" /></td>
                <td><input v-model.number="sec.limit" type="number" min="1" max="12" class="input" style="width: 80px" /></td>
                <td><input v-model.number="sec.order" type="number" class="input" style="width: 75px" /></td>
                <td><input v-model="sec.enabled" type="checkbox" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px">
          <h3 style="margin: 0">۵. منوی ناوبری سایت</h3>
          <button class="btn btn-outline btn-sm" @click="addNavLink"><Plus :size="15" /> افزودن آیتم منو</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>عنوان منو</th><th>مسیر یا لینک</th><th>ترتیب</th><th>نمایش</th><th>تب جدید</th><th>حذف</th></tr></thead>
            <tbody>
              <tr v-for="(nav, idx) in settings.navigation_links" :key="nav.id">
                <td><input v-model="nav.label" class="input" /></td>
                <td><input v-model="nav.path" class="input" dir="ltr" /></td>
                <td><input v-model.number="nav.order" type="number" class="input" style="width: 70px" /></td>
                <td><input v-model="nav.visible" type="checkbox" /></td>
                <td><input v-model="nav.open_new_tab" type="checkbox" /></td>
                <td><button class="btn btn-danger btn-sm" @click="settings.navigation_links.splice(idx, 1)"><Trash2 :size="14" /></button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 style="margin-top: 0">۶. پرداخت کارت به کارت، درگاه مستقیم و مهمان‌ها</h3>
          <div class="check-list">
            <label><input v-model="settings.features.enable_card_transfer" type="checkbox" /> فعال‌سازی پرداخت کارت به کارت با آپلود فیش</label>
            <label><input v-model="settings.features.enable_direct_gateway" type="checkbox" /> فعال‌سازی درگاه مستقیم بانکی</label>
            <label><input v-model="settings.features.allow_guest_event_registration" type="checkbox" /> اجازه ثبت‌نام مهمان در رویدادهای آزاد</label>
            <label><input v-model="settings.features.allow_guest_donations" type="checkbox" /> اجازه پرداخت نذورات توسط مهمان</label>
            <label><input v-model="settings.features.allow_guest_submissions" type="checkbox" /> اجازه ارسال پیام/درخواست توسط مهمان</label>
            <label><input v-model="settings.features.enable_otp_login" type="checkbox" /> ورود با کد یک‌بارمصرف (OTP)</label>
            <label><input v-model="settings.features.enable_user_registration" type="checkbox" /> امکان ثبت‌نام کاربر جدید</label>
          </div>
          <div class="grid-2" style="margin-top: 14px">
            <div class="field"><label>شماره کارت واریز</label><input v-model="settings.features.card_number" class="input" dir="ltr" /></div>
            <div class="field"><label>به نام صاحب کارت</label><input v-model="settings.features.card_holder_name" class="input" /></div>
            <div class="field">
              <label>درگاه پرداخت (برای زمان اتصال)</label>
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
                <option value="ippanel">IPPanel (مشابه کافه فکر)</option>
              </select>
            </div>
            <div v-if="settings.features.sms_provider === 'ippanel'" class="field"><label>کلید API پیامک</label><input v-model="settings.features.sms_api_key" class="input" dir="ltr" /></div>
            <div v-if="settings.features.sms_provider === 'ippanel'" class="field"><label>کد الگو (Pattern Code)</label><input v-model="settings.features.sms_pattern_code" class="input" dir="ltr" /></div>
            <div v-if="settings.features.sms_provider === 'ippanel'" class="field"><label>شماره فرستنده</label><input v-model="settings.features.sms_originator" class="input" dir="ltr" /></div>
          </div>
        </div>

        <div class="card">
          <h3 style="margin-top: 0">۷. اطلاعات تماس، ایتا، قرآن و باشگاه نوجوانان</h3>
          <div class="grid-2">
            <div class="field"><label>آدرس مسجد</label><input v-model="settings.contact.address" class="input" /></div>
            <div class="field"><label>تلفن ثابت</label><input v-model="settings.contact.phone" class="input" dir="ltr" /></div>
            <div class="field"><label>شماره موبایل ارتباطی</label><input v-model="settings.contact.mobile" class="input" dir="ltr" /></div>
            <div class="field"><label>ایمیل</label><input v-model="settings.contact.email" class="input" dir="ltr" /></div>
            <div class="field"><label>لینک کانال ایتا (آیکون فوتر)</label><input v-model="settings.contact.eitaa_channel_url" class="input" dir="ltr" /></div>
            <div class="field"><label>متن کپی‌رایت فوتر</label><input v-model="settings.contact.footer_text" class="input" /></div>
          </div>

          <div class="grid-2" style="margin-top: 14px">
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

          <div class="check-list" style="margin-top: 12px">
            <label><input v-model="settings.features.quran_enabled" type="checkbox" /> فعال‌سازی بخش قرآن آنلاین</label>
            <label><input v-model="settings.features.quran_show_audio" type="checkbox" /> نمایش صوت تلاوت آیات قرآن</label>
            <label><input v-model="settings.features.youth_enabled" type="checkbox" /> فعال‌سازی بخش نوجوانان در بالای سایت</label>
            <label><input v-model="settings.features.basij_enabled" type="checkbox" /> فعال‌سازی بخش بسیج در بالای سایت</label>
          </div>
          <p class="muted" style="margin-top: 10px">نکته: اوقات شرعی به صورت خودکار بر اساس محاسبات نجومی استان انتخابی کاربر (پیش‌فرض: قم) نمایش داده می‌شود.</p>
        </div>

        <div class="card">
          <h3 style="margin-top: 0">۸. فیلدهای فرم عضویت اختیاری در «نوجوانان» و «پایگاه بسیج» (صفحه پروفایل کاربر)</h3>
          <div class="grid-2">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px">
                <strong>فیلدهای عضویت نوجوانان</strong>
                <button class="btn btn-outline btn-sm" @click="addJoinField('youth_join_fields')"><Plus :size="14" /> افزودن فیلد</button>
              </div>
              <div v-for="(f, idx) in settings.youth_join_fields" :key="f.name" class="join-field-row">
                <input v-model="f.label" class="input" placeholder="عنوان فیلد" />
                <select v-model="f.field_type" class="select">
                  <option value="text">متنی</option>
                  <option value="number">عددی</option>
                  <option value="select">لیست کشویی</option>
                  <option value="textarea">متن بلند</option>
                </select>
                <button class="btn btn-danger btn-sm" @click="settings.youth_join_fields.splice(idx, 1)"><Trash2 :size="14" /></button>
              </div>
            </div>

            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px">
                <strong>فیلدهای عضویت بسیج</strong>
                <button class="btn btn-outline btn-sm" @click="addJoinField('basij_join_fields')"><Plus :size="14" /> افزودن فیلد</button>
              </div>
              <div v-for="(f, idx) in settings.basij_join_fields" :key="f.name" class="join-field-row">
                <input v-model="f.label" class="input" placeholder="عنوان فیلد" />
                <select v-model="f.field_type" class="select">
                  <option value="text">متنی</option>
                  <option value="number">عددی</option>
                  <option value="select">لیست کشویی</option>
                  <option value="textarea">متن بلند</option>
                </select>
                <button class="btn btn-danger btn-sm" @click="settings.basij_join_fields.splice(idx, 1)"><Trash2 :size="14" /></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AdminLayout>
</template>

<style scoped>
.page-head { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 20px; }
.settings-stack { display: flex; flex-direction: column; gap: 18px; }
.check-list { display: flex; flex-direction: column; gap: 10px; font-size: 0.9rem; }
.check-list label { display: flex; align-items: center; gap: 8px; }
.join-field-row { display: grid; grid-template-columns: 1.4fr 1fr auto; gap: 8px; margin-bottom: 8px; align-items: center; }
</style>
