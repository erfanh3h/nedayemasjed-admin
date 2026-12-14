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
  FolderPlus,
  HeartHandshake,
  Infinity as InfinityIcon,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import CategoryManagerModal from '../components/CategoryManagerModal.vue'
import CoverImageUploader from '../components/CoverImageUploader.vue'
import HashtagInput from '../components/HashtagInput.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CampaignCategoryItem, CampaignItem, CategoryItem, PaymentItem, PublicTransparencyReport } from '../types'
import { formatIsoMonthToJalali, formatIsoToJalaliDateTime } from '../utils/jalali'
import { resolveCoverUpload } from '../utils/uploadHelper'

const route = useRoute()
const canPayments = computed(() => adminStore.hasAnyPermission(['payments.view', 'payments.cash', 'payments.review']))
const canCash = computed(() => adminStore.hasAnyPermission(['payments.cash', 'payments.view']))
const canReviewCard = computed(() => adminStore.hasAnyPermission(['payments.review', 'payments.view']))
const canCampaigns = computed(() => adminStore.hasPermission('campaigns.manage'))
const canReports = computed(() => adminStore.hasPermission('reports.view'))
const activeTab = ref<'payments' | 'campaigns' | 'transparency'>('campaigns')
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
const charityCategories = ref<CategoryItem[]>([])
const showCategoryModal = ref(false)

const editingCardPayment = ref<PaymentItem | null>(null)
const cardEditSaving = ref(false)
const cardEditForm = reactive({
  amount_toman: 0,
  status: 'paid' as 'paid' | 'pending_review' | 'failed',
  ref_id: '',
  admin_note: '',
})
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
  collected_amount_toman: 0,
  is_unlimited: false,
  allow_guest: true,
  is_active: true,
  is_featured: true,
  show_in_header: false,
  tags: [] as string[],
})

const QUICK_AMOUNT_STEPS = [
  { delta: 100_000, label: '+۱۰۰ هـ' },
  { delta: 500_000, label: '+۵۰۰ هـ' },
  { delta: 1_000_000, label: '+۱ م' },
  { delta: 5_000_000, label: '+۵ م' },
]
const adjustingCampaignId = ref<string | null>(null)
const adjustAmountInput = ref(0)
const savingAmountId = ref<string | null>(null)

function openExactAmountEditor(c: CampaignItem) {
  adjustingCampaignId.value = c.id
  adjustAmountInput.value = c.collected_amount_toman || 0
}

async function updateCampaignCollectedAmount(c: CampaignItem, value: number, mode: 'add' | 'set') {
  if (savingAmountId.value) return
  const nextVal = Math.max(0, Math.floor(mode === 'add' ? (c.collected_amount_toman || 0) + value : value))
  savingAmountId.value = c.id
  try {
    const updated = await AdminApi.updateCampaign(c.id, { collected_amount_toman: nextVal })
    Object.assign(c, updated)
    adjustingCampaignId.value = null
    adminStore.toast(`مبلغ «${c.title}» به ${fmt(nextVal)} تومان به‌روزرسانی شد.`, 'success')
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در تغییر مبلغ پویش', 'error')
  } finally {
    savingAmountId.value = null
  }
}

function campaignPct(c: CampaignItem): number {
  if (c.is_unlimited || !c.goal_amount_toman || c.goal_amount_toman <= 0) return 0
  return Math.min(100, Math.round(((c.collected_amount_toman || 0) / c.goal_amount_toman) * 100))
}

function isCampaignCompleted(c: CampaignItem): boolean {
  if (c.is_unlimited || !c.goal_amount_toman || c.goal_amount_toman <= 0) return false
  return Boolean(c.is_completed) || (c.collected_amount_toman || 0) >= c.goal_amount_toman
}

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
    const [cRes, pRes, sRes, trRes, catRes] = await Promise.all([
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
      AdminApi.getCategories('charity').catch(() => ({ items: [] as CategoryItem[] })),
    ])
    charityCategories.value = catRes.items || []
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
  form.collected_amount_toman = 0
  form.is_unlimited = false
  form.allow_guest = true
  form.is_active = true
  form.is_featured = true
  form.show_in_header = false
  form.tags = []
}

function editCampaign(c: CampaignItem) {
  editingCampaignId.value = c.id
  campaignCoverFile.value = null
  form.title = c.title
  form.description = c.description
  form.category = c.category
  form.cover_image_url = c.cover_image_url || ''
  form.is_unlimited = Boolean(c.is_unlimited) || !c.goal_amount_toman || c.goal_amount_toman <= 0
  form.goal_amount_toman = form.is_unlimited ? 0 : c.goal_amount_toman
  form.collected_amount_toman = c.collected_amount_toman || 0
  form.allow_guest = c.allow_guest
  form.is_active = c.is_active
  form.is_featured = c.is_featured
  form.show_in_header = Boolean(c.show_in_header)
  form.tags = [...(c.tags || [])]
  showCashForm.value = false
  showForm.value = true
}

async function saveCampaign() {
  savingCampaign.value = true
  try {
    const coverUrl = await resolveCoverUpload(form.cover_image_url, campaignCoverFile.value, 'campaigns', form.title)
    const payload = {
      ...form,
      goal_amount_toman: form.is_unlimited ? 0 : Math.max(0, Number(form.goal_amount_toman || 0)),
      collected_amount_toman: Math.max(0, Math.floor(Number(form.collected_amount_toman || 0))),
      cover_image_url: coverUrl,
    }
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


function isCardTransfer(p: PaymentItem): boolean {
  return p.payment_method === 'card_transfer' || p.gateway === 'card_transfer'
}

function openCardEditModal(p: PaymentItem) {
  if (!isCardTransfer(p) || !canReviewCard.value) return
  editingCardPayment.value = p
  cardEditForm.amount_toman = p.amount_toman
  cardEditForm.status = p.status === 'failed' ? 'failed' : p.status === 'pending_review' ? 'pending_review' : 'paid'
  cardEditForm.ref_id = p.ref_id || ''
  cardEditForm.admin_note = p.admin_note || ''
}

const cardEditDelta = computed(() => {
  if (!editingCardPayment.value) return 0
  return Number(cardEditForm.amount_toman || 0) - Number(editingCardPayment.value.amount_toman || 0)
})

async function submitCardEdit(overrideStatus?: 'paid' | 'pending_review' | 'failed') {
  if (!editingCardPayment.value || cardEditSaving.value) return
  const targetStatus = overrideStatus || cardEditForm.status
  const amt = Math.floor(Number(cardEditForm.amount_toman || 0))
  if (amt < 1000) {
    adminStore.toast('مبلغ تراکنش باید حداقل ۱٬۰۰۰ تومان باشد.', 'error')
    return
  }
  cardEditSaving.value = true
  try {
    await AdminApi.editCardPayment(editingCardPayment.value.id, {
      amount_toman: amt,
      status: targetStatus,
      ref_id: cardEditForm.ref_id.trim(),
      admin_note: cardEditForm.admin_note.trim(),
    })
    const msg =
      targetStatus === 'failed'
        ? 'تراکنش کارت به کارت رد شد و مبلغ پویش به‌روزرسانی گردید.'
        : 'تغییرات تراکنش کارت به کارت ثبت و مبلغ پویش به‌روزرسانی شد.'
    adminStore.toast(msg, targetStatus === 'failed' ? 'info' : 'success')
    editingCardPayment.value = null
    await loadAll()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ویرایش تراکنش کارت به کارت', 'error')
  } finally {
    cardEditSaving.value = false
  }
}

async function onCharityCategoryChanged(created?: CategoryItem) {
  const res = await AdminApi.getCategories('charity').catch(() => ({ items: [] as CategoryItem[] }))
  charityCategories.value = res.items || []
  if (created) form.category = created.label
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
  if (false && route.query.cash === '1' && canPayments.value) {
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
        <button v-if="canCampaigns" type="button" class="btn btn-outline" @click="showCategoryModal = true">
          <FolderPlus :size="15" />
          <span>دسته‌بندی جدید</span>
        </button>
        <button v-if="adminStore.hasPermission('reports.export')" type="button" class="btn btn-outline btn-sm" @click="downloadExcel">
          <Download :size="15" /> خروجی اکسل
        </button>
        <!-- Hidden for now: cash payment button -->
        <button
          v-if="false && adminStore.hasPermission('payments.view')"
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
      <div v-if="false" class="card mini-stat">
        <span class="muted">مجموع تراکنش‌های تاییدشده (فیلتر فعلی)</span>
        <strong class="tabular">{{ fmt(totalPaidAmount) }} تومان</strong>
      </div>
      <div v-if="false" class="card mini-stat">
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

    <!-- Cash Registration Form (Hidden for now) -->
    <div v-if="false && showCashForm && canCash" class="card form-panel">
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
          <div v-if="editingCampaignId" class="field">
            <label>مبلغ جمع‌آوری‌شده فعلی (تومان)</label>
            <input v-model.number="form.collected_amount_toman" type="number" min="0" step="1000" class="input" />
          </div>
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
          <label>دسته‌بندی پویش</label>
          <div style="display: flex; gap: 8px; align-items: center">
            <select v-if="charityCategories.length" v-model="form.category" class="select" style="flex: 1">
              <option v-for="c in charityCategories" :key="c.id" :value="c.label">{{ c.label }}</option>
            </select>
            <input v-else v-model="form.category" class="input" style="flex: 1" required />
            <button type="button" class="btn btn-outline btn-sm" title="ایجاد دسته‌بندی جدید" @click="showCategoryModal = true">
              <Plus :size="14" /> جدید
            </button>
          </div>
        </div>
        <div class="field">
          <label>سقف / هدف مالی (تومان)</label>
          <div style="display: flex; flex-direction: column; gap: 8px">
            <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.85rem; cursor: pointer">
              <input v-model="form.is_unlimited" type="checkbox" />
              <strong>بدون سقف مبلغ (نذور و هدایای نامحدود)</strong>
            </label>
            <input
              v-if="!form.is_unlimited"
              v-model.number="form.goal_amount_toman"
              type="number"
              min="1000"
              class="input"
              placeholder="مبلغ هدف به تومان..."
            />
            <div v-else class="badge badge-green" style="width: fit-content">
              <InfinityIcon :size="14" /> بدون سقف — کاربران می‌توانند بدون محدودیت مبلغ مشارکت کنند
            </div>
          </div>
          <div v-if="editingCampaignId" class="field">
            <label>مبلغ جمع‌آوری‌شده فعلی (تومان)</label>
            <input v-model.number="form.collected_amount_toman" type="number" min="0" step="1000" class="input" />
          </div>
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
          <div v-if="editingCampaignId" class="field">
            <label>مبلغ جمع‌آوری‌شده فعلی (تومان)</label>
            <input v-model.number="form.collected_amount_toman" type="number" min="0" step="1000" class="input" />
          </div>
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <HashtagInput v-model="form.tags" />
          <div v-if="editingCampaignId" class="field">
            <label>مبلغ جمع‌آوری‌شده فعلی (تومان)</label>
            <input v-model.number="form.collected_amount_toman" type="number" min="0" step="1000" class="input" />
          </div>
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <label>توضیحات پویش</label>
          <textarea v-model="form.description" class="textarea" rows="2" />
        </div>
        <div class="cash-foot" style="grid-column: 1 / -1">
          <div style="display: flex; gap: 18px; flex-wrap: wrap; font-size: 0.86rem">
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="form.is_active" type="checkbox" /> پویش فعال باشد</label>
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
      <!-- Hidden for now: transactions & receipts tab -->
      <button v-if="false && canPayments" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'payments' }" @click="activeTab = 'payments'">
        <Wallet :size="15" />
        <span>تراکنش‌ها و بررسی فیش‌ها</span>
        <span class="seg-count">({{ fmt(payments.length) }})</span>
      </button>
      <button v-if="canCampaigns || canPayments" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'campaigns' }" @click="activeTab = 'campaigns'">
        <HeartHandshake :size="15" />
        <span>پویش‌های نذورات</span>
        <span class="seg-count">({{ fmt(campaigns.length) }})</span>
      </button>
      <!-- Hidden for now: transparency tab -->
      <button
        v-if="false && adminStore.hasPermission('reports.view')"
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
            <tr
              v-for="p in filteredPayments"
              :key="p.id"
              :class="{ 'clickable-card-row': isCardTransfer(p) && canReviewCard }"
              @click="isCardTransfer(p) && canReviewCard ? openCardEditModal(p) : undefined"
            >
              <td>
                <code>{{ p.tracking_code }}</code>
                <div class="muted text-sm tabular" style="margin-top: 3px">{{ formatIsoToJalaliDateTime(p.created_at) }}</div>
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
              <td class="tabular">
                <strong>{{ fmt(p.amount_toman) }}</strong> تومان
                <div v-if="p.original_amount_toman && p.original_amount_toman !== p.amount_toman" class="muted text-sm" style="text-decoration: line-through">
                  مبلغ اولیه: {{ fmt(p.original_amount_toman) }}
                </div>
              </td>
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
              <td @click.stop>
                <div v-if="isCardTransfer(p) && canReviewCard" style="display: flex; gap: 6px; flex-wrap: wrap">
                  <button
                    v-if="p.status === 'pending_review'"
                    type="button"
                    class="btn btn-primary btn-sm btn-icon"
                    title="تایید سریع فیش"
                    aria-label="تایید سریع فیش"
                    @click="reviewPayment(p.id, 'approve')"
                  >
                    <Check :size="14" />
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    title="ویرایش مبلغ یا وضعیت فیش کارت به کارت"
                    @click="openCardEditModal(p)"
                  >
                    <Edit3 :size="13" /> ویرایش / بررسی
                  </button>
                  <button
                    v-if="p.status !== 'failed'"
                    type="button"
                    class="btn btn-danger btn-sm btn-icon"
                    title="رد تراکنش و کسر از پویش"
                    aria-label="رد تراکنش"
                    @click="reviewPayment(p.id, 'reject')"
                  >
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
              <th>عنوان پویش و وضعیت</th>
              <th>دسته‌بندی</th>
              <th>مبلغ جمع‌آوری‌شده و تغییر سریع</th>
              <th>هدف مالی</th>
              <th>دسترسی</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in campaigns" :key="c.id">
              <td>
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap">
                  <strong>{{ c.title }}</strong>
                  <span v-if="!c.is_active" class="badge badge-red">غیرفعال</span>
                  <span v-else-if="isCampaignCompleted(c)" class="badge badge-blue">تکمیل‌شده</span>
                  <span v-else class="badge badge-green">فعال</span>
                </div>
                <div v-if="c.tags?.length" class="table-tags">
                  <span v-for="t in c.tags" :key="t" class="table-tag">#{{ t }}</span>
                </div>
              </td>
              <td><span class="badge badge-neutral">{{ c.category }}</span></td>
              <td class="tabular" style="min-width: 260px">
                <div class="camp-amt-head">
                  <strong>{{ fmt(c.collected_amount_toman) }}</strong>
                  <span class="muted text-sm">تومان</span>
                  <span v-if="!c.is_unlimited && c.goal_amount_toman > 0" class="camp-pct-pill">
                    {{ fmt(campaignPct(c)) }}٪
                  </span>
                </div>
                <div v-if="!c.is_unlimited && c.goal_amount_toman > 0" class="camp-mini-track">
                  <div class="camp-mini-fill" :style="{ width: `${campaignPct(c)}%` }" />
                </div>

                <div v-if="adminStore.hasPermission('campaigns.manage')" class="camp-adjust-bar">
                  <button
                    v-for="step in QUICK_AMOUNT_STEPS"
                    :key="step.delta"
                    type="button"
                    class="quick-step-btn"
                    :disabled="savingAmountId === c.id"
                    :title="`افزایش ${fmt(step.delta)} تومان`"
                    @click="updateCampaignCollectedAmount(c, step.delta, 'add')"
                  >
                    {{ step.label }}
                  </button>
                  <button
                    type="button"
                    class="quick-step-btn is-edit"
                    :disabled="savingAmountId === c.id"
                    @click="adjustingCampaignId === c.id ? (adjustingCampaignId = null) : openExactAmountEditor(c)"
                  >
                    <Edit3 :size="11" /> تغییر دقیق
                  </button>
                </div>

                <form
                  v-if="adjustingCampaignId === c.id"
                  class="exact-amt-form"
                  @submit.prevent="updateCampaignCollectedAmount(c, adjustAmountInput, 'set')"
                >
                  <input
                    v-model.number="adjustAmountInput"
                    type="number"
                    min="0"
                    step="1000"
                    class="input exact-amt-input"
                    dir="ltr"
                    aria-label="مبلغ جدید به تومان"
                  />
                  <button type="submit" class="btn btn-primary btn-sm" :disabled="savingAmountId === c.id">
                    ثبت
                  </button>
                  <button type="button" class="btn btn-outline btn-sm" @click="adjustingCampaignId = null">
                    لغو
                  </button>
                </form>
              </td>
              <td class="tabular">
                <span v-if="c.is_unlimited || !c.goal_amount_toman || c.goal_amount_toman <= 0" class="badge badge-green">بدون سقف (نامحدود)</span>
                <template v-else>{{ fmt(c.goal_amount_toman) }} تومان</template>
              </td>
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

    <Teleport to="body">
      <div v-if="editingCardPayment" class="card-edit-overlay" @click.self="editingCardPayment = null">
        <div class="card-edit-modal card" role="dialog" aria-modal="true" aria-label="بررسی و ویرایش تراکنش کارت به کارت">
          <div class="card-header" style="margin-bottom: 12px">
            <div>
              <h3 class="card-title" style="margin: 0">مدیریت تراکنش کارت به کارت</h3>
              <div class="muted text-sm tabular" style="margin-top: 3px">
                کد پیگیری: <strong dir="ltr">{{ editingCardPayment.tracking_code }}</strong> · {{ editingCardPayment.target_title }}
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm btn-icon" aria-label="بستن" @click="editingCardPayment = null">
              <X :size="16" />
            </button>
          </div>

          <div class="card-edit-meta">
            <div><span class="muted text-sm">پرداخت‌کننده:</span> <strong>{{ editingCardPayment.full_name }}</strong></div>
            <div><span class="muted text-sm">موبایل:</span> <strong dir="ltr">{{ editingCardPayment.mobile }}</strong></div>
            <div><span class="muted text-sm">وضعیت فعلی:</span> <span class="badge badge-neutral">{{ statusLabel(editingCardPayment.status) }}</span></div>
            <div v-if="editingCardPayment.receipt_image_url">
              <a :href="editingCardPayment.receipt_image_url" target="_blank" rel="noopener" style="color: var(--primary); font-weight: 700">
                مشاهده تصویر فیش بانکی ↗
              </a>
            </div>
          </div>

          <form class="card-edit-form" @submit.prevent="submitCardEdit()">
            <div class="field">
              <label>مبلغ تاییدشده / اصلاح‌شده (تومان) *</label>
              <input v-model.number="cardEditForm.amount_toman" type="number" min="1000" step="1000" class="input" required />
              <div v-if="cardEditDelta !== 0" class="text-sm" :style="{ color: cardEditDelta < 0 ? '#b45309' : 'var(--primary)', fontWeight: 700 }">
                {{ cardEditDelta < 0 ? `کاهش ${fmt(Math.abs(cardEditDelta))} تومان از جمع پویش` : `افزایش ${fmt(cardEditDelta)} تومان به جمع پویش` }}
              </div>
            </div>

            <div class="field">
              <label>وضعیت تراکنش</label>
              <select v-model="cardEditForm.status" class="select">
                <option value="paid">تاییدشده / موفق (محاسبه در جمع پویش)</option>
                <option value="pending_review">در صف بررسی فیش</option>
                <option value="failed">ردشده / ناموفق (کسر کامل از پویش)</option>
              </select>
            </div>

            <div class="field">
              <label>شماره پیگیری / مرجع بانکی</label>
              <input v-model="cardEditForm.ref_id" class="input" dir="ltr" placeholder="شماره ارجاع فیش..." />
            </div>

            <div class="field">
              <label>توضیحات / علت ویرایش یا رد (داخلی)</label>
              <textarea v-model="cardEditForm.admin_note" class="textarea" rows="2" placeholder="مثلاً: مبلغ واقعی فیش ۳۰۰ هزار تومان بود یا فیش نامعتبر است..." />
            </div>

            <div class="card-edit-actions">
              <button type="submit" class="btn btn-primary" :disabled="cardEditSaving">
                <Check :size="15" />
                <span>{{ cardEditSaving ? 'در حال ذخیره...' : 'ذخیره تغییرات و به‌روزرسانی پویش' }}</span>
              </button>
              <button
                v-if="editingCardPayment.status !== 'failed'"
                type="button"
                class="btn btn-danger"
                :disabled="cardEditSaving"
                @click="submitCardEdit('failed')"
              >
                <X :size="15" />
                <span>رد کامل تراکنش</span>
              </button>
              <button type="button" class="btn btn-outline" :disabled="cardEditSaving" @click="editingCardPayment = null">
                انصراف
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <CategoryManagerModal
      v-model:open="showCategoryModal"
      scope="charity"
      :categories="charityCategories"
      @changed="onCharityCategoryChanged"
    />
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

.clickable-card-row { cursor: pointer; transition: background-color 0.14s ease; }
.clickable-card-row:hover td { background: var(--bg-surface-2); }
.card-edit-overlay {
  position: fixed; inset: 0; z-index: 95; background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(3px); display: grid; place-items: center; padding: 16px;
}
.card-edit-modal { width: min(560px, 100%); max-height: 88vh; overflow-y: auto; padding: 20px; }
.card-edit-meta {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 8px 14px; padding: 12px 14px; border-radius: 10px;
  background: var(--bg-surface-2); border: 1px solid var(--border); margin-bottom: 14px;
}
.card-edit-form { display: flex; flex-direction: column; gap: 12px; }
.card-edit-actions { display: flex; gap: 8px; flex-wrap: wrap; padding-top: 8px; border-top: 1px solid var(--border); }

.camp-amt-head { display: flex; align-items: baseline; gap: 5px; flex-wrap: wrap; }
.camp-pct-pill {
  margin-right: auto; font-size: 0.72rem; font-weight: 800; padding: 1px 7px;
  border-radius: 999px; background: var(--primary-soft); color: var(--primary);
}
.camp-mini-track {
  height: 5px; border-radius: 999px; background: var(--bg-surface-2);
  overflow: hidden; margin-top: 5px; border: 1px solid var(--border);
}
.camp-mini-fill {
  height: 100%; border-radius: 999px;
  background: linear-gradient(90deg, var(--primary), var(--accent)); transition: width 0.25s ease;
}
.camp-adjust-bar { display: flex; gap: 5px; flex-wrap: wrap; margin-top: 7px; }
.quick-step-btn {
  display: inline-flex; align-items: center; gap: 3px;
  padding: 2px 7px; border-radius: 6px; font-size: 0.72rem; font-weight: 700;
  border: 1px solid var(--border-strong); background: var(--bg-surface-2);
  color: var(--primary); cursor: pointer; transition: all 0.14s ease;
}
.quick-step-btn:hover:not(:disabled) { background: var(--primary); color: #fff; border-color: var(--primary); }
.quick-step-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.quick-step-btn.is-edit { color: var(--text-main); }
.quick-step-btn.is-edit:hover:not(:disabled) { background: var(--text-main); color: var(--bg-card); border-color: var(--text-main); }
.exact-amt-form { display: flex; gap: 6px; align-items: center; margin-top: 7px; }
.exact-amt-input { max-width: 145px; padding: 5px 8px; font-size: 0.82rem; }
</style>
