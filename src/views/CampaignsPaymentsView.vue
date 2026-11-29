<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Banknote, Check, Clock, Download, HeartHandshake, Plus, Search, Trash2, Wallet, X } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CampaignCategoryItem, CampaignItem, PaymentItem } from '../types'

const campaigns = ref<CampaignItem[]>([])
const categories = ref<CampaignCategoryItem[]>([])
const payments = ref<PaymentItem[]>([])
const loading = ref(true)
const activeTab = ref<'payments' | 'campaigns'>('payments')
const showForm = ref(false)
const showCashForm = ref(false)
const statusFilter = ref('')
const actorFilter = ref('')
const paymentSearch = ref('')

const cashForm = reactive({
  target_id: '',
  amount_toman: 100000,
  donor_name: '',
  donor_mobile: '',
  receipt_number: '',
  description: '',
  is_anonymous_public: false,
})

const form = reactive({
  title: '',
  description: '',
  category: 'کمک مومنانه و خیریه',
  goal_amount_toman: 10000000,
  allow_guest: true,
  is_active: true,
  is_featured: true,
  show_in_header: false,
})

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

const pendingReviewCount = computed(() => payments.value.filter((p) => p.status === 'pending_review').length)
const totalPaidAmount = computed(() =>
  payments.value.filter((p) => p.status === 'paid').reduce((sum, p) => sum + (p.amount_toman || 0), 0),
)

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

async function loadAll() {
  loading.value = true
  try {
    const [cRes, pRes, sRes] = await Promise.all([
      AdminApi.getCampaigns(),
      AdminApi.getPayments({ status: statusFilter.value || undefined, actor_type: actorFilter.value || undefined }),
      AdminApi.getSettings().catch(() => null),
    ])
    campaigns.value = cRes.items
    payments.value = pRes.items
    if (campaigns.value.length && !cashForm.target_id) {
      cashForm.target_id = campaigns.value[0].id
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

async function createCampaign() {
  await AdminApi.createCampaign({ ...form })
  adminStore.toast('پویش جدید ایجاد شد.', 'success')
  showForm.value = false
  form.title = ''
  form.description = ''
  form.show_in_header = false
  await loadAll()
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
      is_anonymous_public: cashForm.is_anonymous_public,
    })
    adminStore.toast('پرداخت نقدی با موفقیت ثبت و به موجودی پویش اضافه شد.', 'success')
    showCashForm.value = false
    cashForm.donor_name = ''
    cashForm.donor_mobile = ''
    cashForm.receipt_number = ''
    cashForm.description = ''
    cashForm.is_anonymous_public = false
    await loadAll()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ثبت پرداخت نقدی', 'error')
  }
}

function methodLabel(m?: string) {
  if (m === 'cash') return 'پرداخت نقدی در مسجد'
  if (m === 'card_transfer' || m === 'card_to_card') return 'کارت به کارت'
  return 'درگاه آنلاین'
}

function downloadExcel() {
  AdminApi.downloadAuthenticatedFile('/api/admin/reports/payments.xlsx', 'nedayemasjed-payments.xlsx')
}

onMounted(loadAll)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">نذورات، پویش‌ها و مدیریت مالی</h1>
        <p class="page-subtitle">بررسی فیش‌های کارت به کارت، ثبت دریافت نقدی در مسجد و مدیریت پویش‌های خیریه</p>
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
          @click="showForm = !showForm; showCashForm = false"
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
          <input v-model.number="cashForm.amount_toman" type="number" min="1000" step="1000" class="input" required />
        </div>
        <div class="field">
          <label>نام خیر (اختیاری)</label>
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
        <div class="field">
          <label>توضیحات</label>
          <input v-model="cashForm.description" class="input" placeholder="دریافت حضوری در مسجد" />
        </div>
        <div class="cash-foot" style="grid-column: 1 / -1">
          <label style="display: inline-flex; align-items: center; gap: 7px; font-size: 0.85rem">
            <input v-model="cashForm.is_anonymous_public" type="checkbox" />
            درج به صورت «خیر گرامی (ناشناس)» در صفحه شفافیت مالی
          </label>
          <button type="submit" class="btn btn-primary">ثبت قطعی پرداخت نقدی</button>
        </div>
      </form>
    </div>

    <!-- New Campaign Form -->
    <div v-if="showForm" class="card form-panel">
      <div class="card-header">
        <h2 class="card-title"><HeartHandshake :size="17" /> ایجاد پویش نذورات جدید</h2>
        <button type="button" class="btn btn-ghost btn-sm" @click="showForm = false">بستن</button>
      </div>
      <form class="form-grid" @submit.prevent="createCampaign">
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
          <label>توضیحات پویش</label>
          <textarea v-model="form.description" class="textarea" rows="2" />
        </div>
        <div class="cash-foot" style="grid-column: 1 / -1">
          <div style="display: flex; gap: 18px; flex-wrap: wrap; font-size: 0.86rem">
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="form.allow_guest" type="checkbox" /> امکان مشارکت مهمان</label>
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="form.is_featured" type="checkbox" /> ویژه در صفحه اصلی</label>
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="form.show_in_header" type="checkbox" /> نمایش در هدر سایت</label>
          </div>
          <button type="submit" class="btn btn-primary">ذخیره پویش</button>
        </div>
      </form>
    </div>

    <!-- Segmented Switch -->
    <div class="seg-tabs" role="tablist">
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'payments' }" @click="activeTab = 'payments'">
        <Wallet :size="15" />
        <span>تراکنش‌ها و بررسی فیش‌ها</span>
        <span class="seg-count">({{ fmt(payments.length) }})</span>
      </button>
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'campaigns' }" @click="activeTab = 'campaigns'">
        <HeartHandshake :size="15" />
        <span>پویش‌های نذورات</span>
        <span class="seg-count">({{ fmt(campaigns.length) }})</span>
      </button>
    </div>

    <!-- Payments Table -->
    <div v-if="activeTab === 'payments'" class="card">
      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="paymentSearch" class="input" placeholder="جستجو بر اساس کد پیگیری، نام، موبایل یا موضوع..." />
        </div>
        <div class="toolbar-group">
          <select v-model="statusFilter" class="select" style="width: auto; min-width: 175px" @change="loadAll">
            <option value="">همه وضعیت‌ها</option>
            <option value="pending_review">نیاز به بررسی فیش</option>
            <option value="paid">موفق / تاییدشده</option>
            <option value="pending">در انتظار درگاه</option>
            <option value="failed">ناموفق / ردشده</option>
          </select>
          <select v-model="actorFilter" class="select" style="width: auto; min-width: 135px" @change="loadAll">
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
              <th>کد پیگیری</th>
              <th>پرداخت‌کننده</th>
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
              <td dir="ltr" class="tabular"><code>{{ p.tracking_code }}</code></td>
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
    <div v-else class="card">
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
                <button
                  v-if="adminStore.hasPermission('campaigns.manage')"
                  type="button"
                  class="btn btn-danger btn-sm btn-icon"
                  :aria-label="`حذف ${c.title}`"
                  @click="deleteCampaign(c.id)"
                >
                  <Trash2 :size="14" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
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
  font-size: 1.35rem;
  font-weight: 800;
}

.cash-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid var(--border-subtle);
}
</style>
