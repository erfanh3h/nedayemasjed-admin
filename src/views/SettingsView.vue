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

function removeNavLink(idx: number) {
  settings.value?.navigation_links.splice(idx, 1)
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
        <p class="muted" style="margin: 4px 0 0">تغییر برندینگ، منوها، ترتیب بخش‌های صفحه اصلی، اوقات شرعی، مهمان‌ها و درگاه پرداخت</p>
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
        <h3 style="margin-top: 0">۲. چیدمان و نمایش بخش‌های صفحه اصلی</h3>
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
          <h3 style="margin: 0">۳. منوی ناوبری سایت</h3>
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
                <td><button class="btn btn-danger btn-sm" @click="removeNavLink(idx)"><Trash2 :size="14" /></button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 style="margin-top: 0">۴. دسترسی مهمان، ورود و درگاه پرداخت</h3>
          <div class="check-list">
            <label><input v-model="settings.features.allow_guest_event_registration" type="checkbox" /> اجازه ثبت‌نام مهمان در رویدادهای آزاد (با نام و موبایل)</label>
            <label><input v-model="settings.features.allow_guest_donations" type="checkbox" /> اجازه پرداخت نذورات توسط مهمان</label>
            <label><input v-model="settings.features.allow_guest_submissions" type="checkbox" /> اجازه ارسال پیام/درخواست توسط مهمان</label>
            <label><input v-model="settings.features.enable_otp_login" type="checkbox" /> ورود با کد یک‌بارمصرف (OTP)</label>
            <label><input v-model="settings.features.enable_user_registration" type="checkbox" /> امکان ثبت‌نام کاربر جدید</label>
          </div>
          <div class="grid-2" style="margin-top: 14px">
            <div class="field">
              <label>درگاه پرداخت فعال</label>
              <select v-model="settings.features.active_payment_gateway" class="select">
                <option value="sandbox">درگاه تست داخلی (Sandbox)</option>
                <option value="zarinpal">زرین‌پال (Zarinpal)</option>
                <option value="zibal">زیبال (Zibal)</option>
              </select>
            </div>
            <div class="field">
              <label>مرچنت زرین‌پال / زیبال</label>
              <input v-model="settings.features.zarinpal_merchant_id" class="input" dir="ltr" placeholder="Merchant ID" />
            </div>
          </div>
        </div>

        <div class="card">
          <h3 style="margin-top: 0">۵. اوقات شرعی و اطلاعات ایتا</h3>
          <div class="grid-2">
            <div class="field"><label>شهر</label><input v-model="settings.prayer_times.city" class="input" /></div>
            <div class="field"><label>آیدی ایتا</label><input v-model="settings.contact.eitaa_id" class="input" dir="ltr" /></div>
            <div class="field"><label>اذان صبح</label><input v-model="settings.prayer_times.fajr" class="input" dir="ltr" /></div>
            <div class="field"><label>اذان ظهر</label><input v-model="settings.prayer_times.dhuhr" class="input" dir="ltr" /></div>
            <div class="field"><label>اذان مغرب</label><input v-model="settings.prayer_times.maghrib" class="input" dir="ltr" /></div>
            <div class="field"><label>لینک کانال ایتا</label><input v-model="settings.contact.eitaa_channel_url" class="input" dir="ltr" /></div>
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
</style>
