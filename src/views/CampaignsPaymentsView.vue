<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  Banknote,
  BarChart3,
  Check,
  Clock,
  Download,
  Edit3,
  HeartHandshake,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import CoverImageUploader from '../components/CoverImageUploader.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CampaignCategoryItem, CampaignItem, PaymentItem, PublicTransparencyReport } from '../types'
import { formatIsoMonthToJalali, formatIsoToJalaliFull } from '../utils/jalali'
import { resolveCoverUpload } from '../utils/uploadHelper'

const route = useRoute()
const canPayments = computed(() => adminStore.hasPermission('payments.view'))
const canCampaigns = computed(() => adminStore.hasPermission('campaigns.manage'))
const canReports = computed(() => adminStore.hasPermission('reports.view'))
const activeTab = ref<'payments' | 'campaigns' | 'transparency'>(
  canPayments.value ? 'payments' : canCampaigns.value ? 'campaigns' : 'transparency',
)
const CASH_PRESETS = [
  { value: 50_000, label: '۵۰ هزار' },
  { value: 100_000, label: '۱۰۰ هزار' },
  { value: 200_000, label: '۲۰۰ هزار' },
  { value: 500_000, label: '۵۰۰ هزار' },
  { value: 1_000_000, label: '۱ میلیون' },
]
const campaigns = ref<CampaignItem[]>([])
const payments = ref<PaymentItem[]>([])
const categories = ref<CampaignCategoryItem[]>([])
const transparency = ref<PublicTransparencyReport | null>(null)
const loading = ref(true)

const statusFilter = ref('')
const actorFilter = ref('')
const fromDate = ref('')
const toDate = ref('')
const paymentSearch = ref('')

const showForm = ref(false)
const showCashForm = ref(false)
const savingCampaign = ref(false)
const editingCampaignId = ref<string | null>(null)
const campaignCoverFile = ref<File | null>(null)

const cashForm = reactive({
  target_id: '',
  amount_toman: 100000,
  donor_name: '',
  donor_mobile: '',
  receipt_number: '',
  description: '',
  payment_date: '',
  is_anonymous_public: false,
})

const form = reactive({
  title: '',
  description: '',
  category: 'کمک مومنانه و خیریه',
  cover_image_url: '',
  goal_amount_toman: 10000000,
  allow_guest: true,
  is_active: true,
  is_featured: true,
  show_in_header: false,
})

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

function fmtShortToman(n: number) {
  const val = n || 0
  if (val >= 1_000_000) {
    return `${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(val / 1_000_000)} م`
  }
  if (val >= 1_000) {
    return `${new Intl.NumberFormat('fa-IR').format(Math.round(val / 1_000))} هـ`
  }
  return fmt(val)
}

const pendingReviewCount = computed(() => payments.value.filter((p) => p.status === 'pending_review').length)
const totalPaidAmount = computed(() =>
  payments.value.filter((p) => p.status === 'paid').reduce((sum, p) => sum + (p.amount_toman || 0), 0),
)

const maxMonthlyTotal = computed(() => {
  const rows = transparency.value?.monthly_trend || []
  return Math.max(1, ...rows.map((m) => m.total_toman || 0))
})

const filteredPayments = computed(() => {
  const q = paymentSearch.value.trim().toLowerCase()
  if (!q) return payments.value
  return payments.value.filter(
    (p) =>
      p.tracking_code.toLowerCase().includes(q) ||
      p.full_name.toLowerCase().includes(q) ||
      p.mobile.includes(q) ||
      p.target_title.toLowerCase().includes(q),
  )
})

function statusLabel(s: string) {
  if (s === 'paid') return 'تاییدشده / موفق'
  if (s === 'pending_review') return 'در انتظار تایید فیش'
  if (s === 'pending') return 'در انتظار درگاه'
  if (s === 'failed') return 'ناموفق / ردشده'
  return s
}

function methodLabel(m?: string) {
  if (m === 'cash') return 'نقدی حضوری'
  if (m === 'card_transfer') return 'کارت به کارت'
  return 'درگاه آنلاین'
}

async function loadAll() {
  loading.value = true
  try {
    const [cRes, pRes, sRes, trRes] = await Promise.all([
      canCampaigns.value || canPayments.value
        ? AdminApi.getCampaigns().catch(() => ({ items: [] as CampaignItem[] }))
        : Promise.resolve({ items: [] as CampaignItem[] }),
      canPayments.value
        ? AdminApi.getPayments({
            status: statusFilter.value || undefined,
            actor_type: actorFilter.value || undefined,
            from_date: fromDate.value || undefined,
            to_date: toDate.value || undefined,
          }).catch(() => ({ items: [] as PaymentItem[] }))
        : Promise.resolve({ items: [] as PaymentItem[] }),
      adminStore.hasPermission('settings.manage')
        ? AdminApi.getSettings().catch(() => null)
        : Promise.resolve(null),
      canReports.value
        ? AdminApi.getTransparencyPreview({
            from_date: fromDate.value || undefined,
            to_date: toDate.value || undefined,
          }).catch(() => null)
        : Promise.resolve(null),
    ])
    campaigns.value = cRes.items
    payments.value = pRes.items
    transparency.value = trRes
    if (campaigns.value.length && !cashForm.target_id) {
      const openCampaign = campaigns.value.find((c) => !c.is_completed) || campaigns.value[0]
      cashForm.target_id = openCampaign.id
    }
    if (sRes?.campaign_categories?.length) {
      categories.value = sRes.campaign_categories
      if (!categories.value.some((c) => c.label === form.category)) {
        form.category = categories.value[0].label
      }
    }
  } finally {
    loading.value = false
  }
}

function resetCampaignForm() {
  editingCampaignId.value = null
  campaignCoverFile.value = null
  form.title = ''
  form.description = ''
  form.cover_image_url = ''
  form.goal_amount_toman = 10000000
  form.allow_guest = true
  form.is_active = true
  form.is_featured = true
  form.show_in_header = false
}

function editCampaign(c: CampaignItem) {
  editingCampaignId.value = c.id
  campaignCoverFile.value = null
  form.title = c.title
  form.description = c.description
  form.category = c.category
  form.cover_image_url = c.cover_image_url || ''
  form.goal_amount_toman = c.goal_amount_toman
  form.allow_guest = c.allow_guest
  form.is_active = c.is_active
  form.is_featured = c.is_featured
  form.show_in_header = Boolean(c.show_in_header)
  showCashForm.value = false
  showForm.value = true
}

async function saveCampaign() {
  savingCampaign.value = true
  try {
    const coverUrl = await resolveCoverUpload(form.cover_image_url, campaignCoverFile.value, 'campaigns', form.title)
    const payload = { ...form, cover_image_url: coverUrl }
    if (editingCampaignId.value) {
      await AdminApi.updateCampaign(editingCampaignId.value, payload)
      adminStore.toast('پویش ویرایش شد.', 'success')
    } else {
      await AdminApi.createCampaign(payload)
      adminStore.toast('پویش جدید ایجاد شد.', 'success')
    }
    showForm.value = false
    resetCampaignForm()
    await loadAll()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ذخیره پویش', 'error')
  } finally {
    savingCampaign.value = false
  }
}

async function deleteCampaign(id: string) {
  await AdminApi.deleteCampaign(id)
  adminStore.toast('پویش حذف شد.', 'info')
  await loadAll()
}

async function reviewPayment(id: string, decision: 'approve' | 'reject') {
  await AdminApi.reviewCardPayment(id, decision, decision === 'approve' ? 'تایید دستی مدیر' : 'رد فیش توسط مدیر')
  adminStore.toast(decision === 'approve' ? 'فیش تایید و مبلغ اضافه شد.' : 'فیش رد شد.', 'info')
  await loadAll()
}

async function submitCashPayment() {
  if (!cashForm.target_id) {
    adminStore.toast('لطفاً پویش یا صندوق مقصد را انتخاب کنید.', 'error')
    return
  }
  try {
    await AdminApi.recordCashPayment({
      purpose: 'donation',
      target_id: cashForm.target_id,
      amount_toman: Number(cashForm.amount_toman),
      donor_name: cashForm.donor_name || undefined,
      donor_mobile: cashForm.donor_mobile || undefined,
      receipt_number: cashForm.receipt_number || undefined,
      description: cashForm.description || undefined,
      payment_date: cashForm.payment_date || undefined,
      is_anonymous_public: cashForm.is_anonymous_public,
    })
    adminStore.toast('پرداخت نقدی با موفقیت ثبت و به موجودی پویش اضافه شد.', 'success')
    showCashForm.value = false
    cashForm.amount_toman = 100000
    cashForm.donor_name = ''
    cashForm.donor_mobile = ''
    cashForm.receipt_number = ''
    cashForm.description = ''
    cashForm.payment_date = ''
    cashForm.is_anonymous_public = false
    await loadAll()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ثبت پرداخت نقدی', 'error')
  }
}

function downloadExcel() {
  const qs = new URLSearchParams()
  if (fromDate.value) qs.set('from_date', fromDate.value)
  if (toDate.value) qs.set('to_date', toDate.value)
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  AdminApi.downloadAuthenticatedFile(`/api/admin/reports/payments.xlsx${suffix}`, 'nedayemasjed-payments.xlsx')
}

watch(() => adminStore.financeRefreshTick, () => {
  loadAll()
})

onMounted(async () => {
  await loadAll()
  if (route.query.cash === '1' && canPayments.value) {
    adminStore.openQuickCash()
  }
})
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">نذورات، پویش‌ها و مدیریت مالی</h1>
        <p class="page-subtitle">بررسی فیش‌های کارت به کارت، ثبت دریافت نقدی در مسجد، پویش‌ها و پیش‌نمایش آمار شفافیت عمومی</p>
      </div>
      <div class="page-actions">
        <button v-if="adminStore.hasPermission('reports.export')" type="button" class="btn btn-outline btn-sm" @click="downloadExcel">
          <Download :size="15" /> خروجی اکسل
        </button>
        <button
          v-if="adminStore.hasPermission('payments.view')"
          type="button"
          class="btn btn-primary btn-sm"
          @click="showCashForm = !showCashForm; showForm = false"
        >
          <Banknote :size="15" /> {{ showCashForm ? 'بستن فرم نقدی' : 'ثبت پرداخت نقدی' }}
        </button>
        <button
          v-if="adminStore.hasPermission('campaigns.manage')"
          type="button"
          class="btn btn-accent btn-sm"
          @click="resetCampaignForm(); showForm = !showForm; showCashForm = false"
        >
          <Plus :size="15" /> {{ showForm ? 'بستن فرم پویش' : 'پویش جدید' }}
        </button>
      </div>
    </div>

    <!-- Summary Strip -->
    <div class="grid-kpis" style="margin-bottom: 20px">
      <div class="card mini-stat">
        <span class="muted">مجموع تراکنش‌های تاییدشده (فیلتر فعلی)</span>
        <strong class="tabular">{{ fmt(totalPaidAmount) }} تومان</strong>
      </div>
      <div class="card mini-stat">
        <span class="muted">فیش‌های نیازمند بررسی مدیر</span>
        <strong class="tabular" :style="{ color: pendingReviewCount > 0 ? 'var(--accent)' : 'var(--primary)' }">
          {{ fmt(pendingReviewCount) }} مورد
        </strong>
      </div>
      <div class="card mini-stat">
        <span class="muted">تعداد پویش‌های ثبت‌شده</span>
        <strong class="tabular">{{ fmt(campaigns.length) }} پویش</strong>
      </div>
    </div>

    <!-- Cash Registration Form -->
    <div v-if="showCashForm" class="card form-panel">
      <div class="card-header">
        <h2 class="card-title"><Banknote :size="17" /> ثبت دریافت وجه نقدی حضوری (صندوق / نذورات در مسجد)</h2>
        <button type="button" class="btn btn-ghost btn-sm" @click="showCashForm = false">بستن</button>
      </div>
      <form class="form-grid" @submit.prevent="submitCashPayment">
        <div class="field">
          <label>پویش یا صندوق مقصد *</label>
          <select v-model="cashForm.target_id" class="select" required>
            <option v-for="c in campaigns" :key="c.id" :value="c.id">{{ c.title }}</option>
          </select>
        </div>
        <div class="field">
          <label>مبلغ دریافتی (تومان) *</label>
          <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 6px">
            <button
              v-for="p in CASH_PRESETS"
              :key="p.value"
              type="button"
              class="btn btn-outline btn-sm"
              :class="{ 'btn-primary': Number(cashForm.amount_toman) === p.value }"
              style="padding: 4px 10px; font-size: 0.76rem"
              @click="cashForm.amount_toman = p.value"
            >
              {{ p.label }}
            </button>
          </div>
          <input v-model.number="cashForm.amount_toman" type="number" min="1000" step="1000" class="input tabular" dir="ltr" required />
        </div>
        <div class="field">
          <label>تاریخ دریافت (تقویم شمسی)</label>
          <PersianDatePicker
            v-model="cashForm.payment_date"
            mode="iso"
            placeholder="امروز (یا انتخاب تاریخ شمسی)"
          />
        </div>
        <div class="field">
          <label>نام خیر (اختیاری — محرمانه در پنل)</label>
          <input v-model="cashForm.donor_name" class="input" placeholder="پیش‌فرض: خیر محترم (پرداخت حضوری)" />
        </div>
        <div class="field">
          <label>شماره موبایل خیر (اختیاری)</label>
          <input v-model="cashForm.donor_mobile" class="input" dir="ltr" placeholder="09..." />
        </div>
        <div class="field">
          <label>شماره قبض کاغذی / مرجع</label>
          <input v-model="cashForm.receipt_number" class="input" dir="ltr" placeholder="مثلاً 1042" />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <label>توضیحات</label>
          <input v-model="cashForm.description" class="input" placeholder="دریافت حضوری در مسجد" />
        </div>
        <div class="cash-foot" style="grid-column: 1 / -1">
          <span class="muted text-sm" style="display: inline-flex; align-items: center; gap: 6px">
            <ShieldCheck :size="15" style="color: var(--primary)" />
            مشخصات فردی پرداخت‌کنندگان محرمانه است و در صفحه شفافیت مالی تنها آمار کلان نمایش داده می‌شود.
          </span>
          <button type="submit" class="btn btn-primary">ثبت قطعی پرداخت نقدی</button>
        </div>
      </form>
    </div>

    <!-- New / Edit Campaign Form -->
    <div v-if="showForm" class="card form-panel">
      <div class="card-header">
        <h2 class="card-title"><HeartHandshake :size="17" /> {{ editingCampaignId ? 'ویرایش پویش نذورات' : 'ایجاد پویش نذورات جدید' }}</h2>
        <button type="button" class="btn btn-ghost btn-sm" @click="showForm = false; resetCampaignForm()">بستن</button>
      </div>
      <form class="form-grid" @submit.prevent="saveCampaign">
        <div class="field"><label>عنوان پویش *</label><input v-model="form.title" class="input" required /></div>
        <div class="field">
          <label>دسته‌بندی فارسی</label>
          <select v-if="categories.length" v-model="form.category" class="select">
            <option v-for="c in categories" :key="c.id" :value="c.label">{{ c.label }}</option>
          </select>
          <input v-else v-model="form.category" class="input" required />
        </div>
        <div class="field">
          <label>هدف مالی (تومان)</label>
          <input v-model.number="form.goal_amount_toman" type="number" min="0" class="input" />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <CoverImageUploader
            v-model="form.cover_image_url"
            v-model:pending-file="campaignCoverFile"
            defer-upload
            category="campaigns"
            :title="form.title"
            label="تصویر شاخص پویش / خیریه (انتخاب فایل مستقیم داخل فرم)"
          />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <label>توضیحات پویش</label>
          <textarea v-model="form.description" class="textarea" rows="2" />
        </div>
        <div class="cash-foot" style="grid-column: 1 / -1">
          <div style="display: flex; gap: 18px; flex-wrap: wrap; font-size: 0.86rem">
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="form.allow_guest" type="checkbox" /> امکان مشارکت مهمان</label>
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="form.is_featured" type="checkbox" /> ویژه در صفحه اصلی</label>
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="form.show_in_header" type="checkbox" /> نمایش در هدر سایت</label>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="savingCampaign">
            {{ savingCampaign ? 'در حال ارسال و ذخیره...' : editingCampaignId ? 'ذخیره تغییرات پویش' : 'ذخیره پویش' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Segmented Switch -->
    <div class="seg-tabs" role="tablist">
      <button v-if="canPayments" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'payments' }" @click="activeTab = 'payments'">
        <Wallet :size="15" />
        <span>تراکنش‌ها و بررسی فیش‌ها</span>
        <span class="seg-count">({{ fmt(payments.length) }})</span>
      </button>
      <button v-if="canCampaigns || canPayments" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'campaigns' }" @click="activeTab = 'campaigns'">
        <HeartHandshake :size="15" />
        <span>پویش‌های نذورات</span>
        <span class="seg-count">({{ fmt(campaigns.length) }})</span>
      </button>
      <button
        v-if="adminStore.hasPermission('reports.view')"
        type="button"
        role="tab"
        class="seg-tab"
        :class="{ active: activeTab === 'transparency' }"
        @click="activeTab = 'transparency'"
      >
        <BarChart3 :size="15" />
        <span>شفافیت مالی عمومی (نمودارها)</span>
      </button>
    </div>

    <!-- Payments Table -->
    <div v-if="activeTab === 'payments' && canPayments" class="card">
      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="paymentSearch" class="input" placeholder="جستجو بر اساس کد پیگیری، نام، موبایل یا موضوع..." />
        </div>
        <div class="toolbar-group">
          <PersianDatePicker
            v-model:from-value="fromDate"
            v-model:to-value="toDate"
            range
            mode="iso"
            compact
            placeholder="بازه تاریخ شمسی..."
            @range-change="loadAll"
          />
          <select v-model="statusFilter" class="select" style="width: auto; min-width: 165px" @change="loadAll">
            <option value="">همه وضعیت‌ها</option>
            <option value="pending_review">نیاز به بررسی فیش</option>
            <option value="paid">موفق / تاییدشده</option>
            <option value="pending">در انتظار درگاه</option>
            <option value="failed">ناموفق / ردشده</option>
          </select>
          <select v-model="actorFilter" class="select" style="width: auto; min-width: 125px" @change="loadAll">
            <option value="">عضو و مهمان</option>
            <option value="user">فقط اعضا</option>
            <option value="guest">فقط مهمان</option>
          </select>
        </div>
      </div>

      <div v-if="loading" style="display: flex; flex-direction: column; gap: 10px">
        <div v-for="i in 4" :key="i" class="skeleton" style="height: 52px" />
      </div>
      <div v-else-if="filteredPayments.length === 0" class="empty-box">
        <Clock :size="26" class="muted" />
        <div class="empty-box-title">تراکنشی یافت نشد</div>
      </div>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>کد پیگیری و تاریخ</th>
              <th>پرداخت‌کننده (محرمانه)</th>
              <th>نوع / روش</th>
              <th>موضوع</th>
              <th>مبلغ</th>
              <th>فیش و کنترل ریسک</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filteredPayments" :key="p.id">
              <td>
                <code>{{ p.tracking_code }}</code>
                <div class="muted text-sm tabular" style="margin-top: 3px">{{ formatIsoToJalaliFull(p.created_at) }}</div>
              </td>
              <td>
                <strong>{{ p.full_name }}</strong>
                <div class="muted text-sm tabular" dir="ltr">{{ p.mobile }}</div>
              </td>
              <td>
                <span class="badge badge-neutral">{{ p.actor_type === 'user' ? 'عضو' : 'مهمان' }}</span>
                <div class="muted text-sm" style="margin-top: 3px">{{ methodLabel(p.payment_method) }}</div>
              </td>
              <td>{{ p.target_title }}</td>
              <td class="tabular"><strong>{{ fmt(p.amount_toman) }}</strong> تومان</td>
              <td>
                <template v-if="p.receipt_image_url">
                  <a :href="p.receipt_image_url" target="_blank" style="color: var(--primary); font-weight: 600">
                    مشاهده فیش ↗
                  </a>
                  <div v-if="p.receipt_analysis" class="muted text-sm tabular">
                    ریسک: {{ p.receipt_analysis.risk_score }}/100
                    <span v-if="p.receipt_analysis.warnings?.length"> · {{ p.receipt_analysis.warnings[0] }}</span>
                  </div>
                </template>
                <span v-else class="muted">—</span>
              </td>
              <td>
                <span
                  class="badge"
                  :class="p.status === 'paid' ? 'badge-green' : p.status === 'failed' ? 'badge-red' : p.status === 'pending_review' ? '' : 'badge-blue'"
                >
                  {{ statusLabel(p.status) }}
                </span>
              </td>
              <td>
                <div v-if="p.status === 'pending_review'" style="display: flex; gap: 6px">
                  <button type="button" class="btn btn-primary btn-sm btn-icon" title="تایید فیش" aria-label="تایید فیش" @click="reviewPayment(p.id, 'approve')">
                    <Check :size="14" />
                  </button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" title="رد فیش" aria-label="رد فیش" @click="reviewPayment(p.id, 'reject')">
                    <X :size="14" />
                  </button>
                </div>
                <span v-else class="muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Campaigns Table -->
    <div v-else-if="activeTab === 'campaigns'" class="card">
      <div v-if="campaigns.length === 0" class="empty-box">
        <HeartHandshake :size="26" class="muted" />
        <div class="empty-box-title">پویشی تعریف نشده است</div>
      </div>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>عنوان پویش</th>
              <th>دسته‌بندی</th>
              <th>مبلغ جمع‌آوری‌شده</th>
              <th>هدف مالی</th>
              <th>دسترسی</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in campaigns" :key="c.id">
              <td><strong>{{ c.title }}</strong></td>
              <td><span class="badge badge-neutral">{{ c.category }}</span></td>
              <td class="tabular"><strong>{{ fmt(c.collected_amount_toman) }}</strong> تومان</td>
              <td class="tabular">{{ fmt(c.goal_amount_toman) }} تومان</td>
              <td>
                <span class="badge" :class="c.allow_guest ? 'badge-green' : ''">
                  {{ c.allow_guest ? 'مهمان و عضو' : 'فقط اعضا' }}
                </span>
              </td>
              <td>
                <div v-if="adminStore.hasPermission('campaigns.manage')" style="display: flex; gap: 6px">
                  <button type="button" class="btn btn-outline btn-sm" @click="editCampaign(c)">
                    <Edit3 :size="14" /> ویرایش
                  </button>
                  <button
                    type="button"
                    class="btn btn-danger btn-sm btn-icon"
                    :aria-label="`حذف ${c.title}`"
                    @click="deleteCampaign(c.id)"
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

    <!-- Public Transparency Preview (Aggregate Only) -->
    <div v-else class="tr-preview-stack">
      <div class="card tr-privacy-banner">
        <ShieldCheck :size="18" style="color: var(--primary); flex-shrink: 0" />
        <div>
          <strong>سیاست حریم خصوصی شفافیت مالی عمومی فعال است</strong>
          <div class="muted text-sm">
            در صفحه عمومی «شفافیت مالی» هیچ نام، شماره موبایل یا کد پیگیری فردی نمایش داده نمی‌شود؛ تنها آمارهای تجمیعی و نمودارهای کلان زیر منتشر می‌گردد.
          </div>
        </div>
      </div>

      <template v-if="transparency">
        <div class="grid-kpis">
          <div class="card mini-stat">
            <span class="muted">کل منابع تاییدشده</span>
            <strong class="tabular">{{ fmt(transparency.summary.total_paid_toman) }} تومان</strong>
          </div>
          <div class="card mini-stat">
            <span class="muted">تعداد کل مشارکت‌ها</span>
            <strong class="tabular">{{ fmt(transparency.summary.total_transactions_count) }} مورد</strong>
          </div>
          <div class="card mini-stat">
            <span class="muted">میانگین هر مشارکت</span>
            <strong class="tabular">{{ fmt(transparency.summary.average_amount_toman) }} تومان</strong>
          </div>
          <div class="card mini-stat">
            <span class="muted">تحقق کل اهداف پویش‌ها</span>
            <strong class="tabular">{{ fmt(transparency.summary.overall_goal_percent) }}٪</strong>
          </div>
        </div>

        <div class="tr-charts-grid">
          <div class="card">
            <h3 class="card-title" style="margin-bottom: 14px">توزیع شیوه پرداخت (آمار عمومی)</h3>
            <div class="share-list">
              <div v-for="m in transparency.by_method" :key="m.method" class="share-row">
                <div class="share-head">
                  <strong>{{ m.label }}</strong>
                  <span class="tabular muted">{{ fmt(m.amount_toman) }} تومان ({{ fmt(m.share_percent) }}٪ · {{ fmt(m.count) }} مورد)</span>
                </div>
                <div class="share-track">
                  <div class="share-fill" :style="{ width: `${m.share_percent}%` }" />
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <h3 class="card-title" style="margin-bottom: 14px">روند ماهانه نذورات (شمسی)</h3>
            <div v-if="transparency.monthly_trend.length === 0" class="muted text-sm">داده‌ای برای نمایش وجود ندارد.</div>
            <div v-else class="tr-bar-chart">
              <div v-for="m in transparency.monthly_trend" :key="m.month" class="tr-bar-col">
                <span class="tr-bar-val tabular">{{ fmtShortToman(m.total_toman) }}</span>
                <div class="tr-bar-track">
                  <div
                    class="tr-bar-fill"
                    :style="{ height: `${Math.max(10, Math.round((m.total_toman / maxMonthlyTotal) * 100))}%` }"
                  />
                </div>
                <span class="tr-bar-lbl">{{ formatIsoMonthToJalali(m.month) }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </AdminLayout>
</template>

<style scoped>
.mini-stat {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mini-stat strong {
  font-size: 1.28rem;
  font-weight: 800;
}

.form-panel {
  margin-bottom: 20px;
}

.cash-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.tr-preview-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tr-privacy-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  border-color: var(--primary);
  background: var(--primary-soft);
}

.tr-charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.share-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.share-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.84rem;
  margin-bottom: 6px;
}

.share-track {
  height: 8px;
  border-radius: 999px;
  background: var(--bg-surface-2);
  overflow: hidden;
}

.share-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--primary);
}

.tr-bar-chart {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  height: 170px;
  padding-top: 8px;
  overflow-x: auto;
}

.tr-bar-col {
  flex: 1;
  min-width: 58px;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.tr-bar-val {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.tr-bar-track {
  flex: 1;
  width: 100%;
  max-width: 30px;
  border-radius: 7px;
  background: var(--bg-surface-2);
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}

.tr-bar-fill {
  width: 100%;
  background: linear-gradient(180deg, var(--primary), var(--accent));
  border-radius: 7px 7px 0 0;
}

.tr-bar-lbl {
  font-size: 0.7rem;
  color: var(--text-secondary);
  white-space: nowrap;
}

@media (max-width: 900px) {
  .tr-charts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
