<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Check, Download, Plus, Trash2, X } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CampaignCategoryItem, CampaignItem, PaymentItem } from '../types'

const campaigns = ref<CampaignItem[]>([])
const categories = ref<CampaignCategoryItem[]>([])
const payments = ref<PaymentItem[]>([])
const showForm = ref(false)
const statusFilter = ref('')
const actorFilter = ref('')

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

async function loadAll() {
  const [cRes, pRes, sRes] = await Promise.all([
    AdminApi.getCampaigns(),
    AdminApi.getPayments({ status: statusFilter.value || undefined, actor_type: actorFilter.value || undefined }),
    AdminApi.getSettings().catch(() => null),
  ])
  campaigns.value = cRes.items
  payments.value = pRes.items
  if (sRes?.campaign_categories?.length) {
    categories.value = sRes.campaign_categories
    if (!categories.value.some((c) => c.label === form.category)) {
      form.category = categories.value[0].label
    }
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

function downloadExcel() {
  AdminApi.downloadAuthenticatedFile('/api/admin/reports/payments.xlsx', 'nedayemasjed-payments.xlsx')
}

onMounted(loadAll)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <h1 style="margin: 0">پویش‌های نذورات، فیش‌های کارت به کارت و تراکنش‌ها</h1>
      <div style="display: flex; gap: 8px">
        <button v-if="adminStore.hasPermission('reports.export')" class="btn btn-outline" @click="downloadExcel"><Download :size="16" /> خروجی اکسل (.xlsx)</button>
        <button v-if="adminStore.hasPermission('campaigns.manage')" class="btn btn-accent" @click="showForm = !showForm"><Plus :size="16" /> پویش جدید</button>
      </div>
    </div>

    <div v-if="showForm" class="card" style="margin-bottom: 20px">
      <form class="grid-2" @submit.prevent="createCampaign">
        <div class="field"><label>عنوان پویش *</label><input v-model="form.title" class="input" required /></div>
        <div class="field">
          <label>دسته‌بندی فارسی (قابل مدیریت در تنظیمات)</label>
          <select v-if="categories.length" v-model="form.category" class="select">
            <option v-for="c in categories" :key="c.id" :value="c.label">{{ c.label }}</option>
          </select>
          <input v-else v-model="form.category" class="input" required />
        </div>
        <div class="field"><label>مبلغ هدف (تومان)</label><input v-model.number="form.goal_amount_toman" type="number" class="input" /></div>
        <div class="field"><label>توضیحات</label><input v-model="form.description" class="input" /></div>
        <div style="display: flex; gap: 14px; flex-wrap: wrap">
          <label><input v-model="form.allow_guest" type="checkbox" /> مجاز برای مهمان</label>
          <label><input v-model="form.is_active" type="checkbox" /> فعال</label>
          <label><input v-model="form.show_in_header" type="checkbox" /> نمایش در هدر سایت</label>
        </div>
        <div><button type="submit" class="btn btn-primary">ثبت پویش</button></div>
      </form>
    </div>

    <div class="card table-wrap" style="margin-bottom: 20px">
      <h3 style="margin-top: 0">پویش‌ها و صندوق‌ها</h3>
      <table>
        <thead><tr><th>عنوان</th><th>دسته‌بندی</th><th>جمع‌آوری‌شده</th><th>هدف</th><th>مهمان</th><th>حذف</th></tr></thead>
        <tbody>
          <tr v-for="c in campaigns" :key="c.id">
            <td><strong>{{ c.title }}</strong></td>
            <td><span class="badge">{{ c.category }}</span></td>
            <td>{{ fmt(c.collected_amount_toman) }} تومان</td>
            <td>{{ fmt(c.goal_amount_toman) }} تومان</td>
            <td><span class="badge">{{ c.allow_guest ? 'مجاز' : 'فقط اعضا' }}</span></td>
            <td><button class="btn btn-danger btn-sm" @click="deleteCampaign(c.id)"><Trash2 :size="14" /></button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px">
        <h3 style="margin: 0">تراکنش‌ها و بررسی فیش‌های کارت به کارت</h3>
        <div style="display: flex; gap: 8px">
          <select v-model="statusFilter" class="select" @change="loadAll">
            <option value="">همه وضعیت‌ها</option>
            <option value="pending_review">نیاز به بررسی فیش</option>
            <option value="paid">موفق / تاییدشده</option>
            <option value="pending">در انتظار درگاه</option>
            <option value="failed">ناموفق / ردشده</option>
          </select>
          <select v-model="actorFilter" class="select" @change="loadAll">
            <option value="">عضو و مهمان</option>
            <option value="user">فقط اعضا</option>
            <option value="guest">فقط مهمان</option>
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead><tr><th>کد پیگیری</th><th>پرداخت‌کننده</th><th>نوع / روش</th><th>موضوع</th><th>مبلغ</th><th>فیش و کنترل ریسک</th><th>وضعیت</th><th>عملیات</th></tr></thead>
          <tbody>
            <tr v-for="p in payments" :key="p.id">
              <td dir="ltr">{{ p.tracking_code }}</td>
              <td>{{ p.full_name }}<div class="muted" dir="ltr">{{ p.mobile }}</div></td>
              <td>
                <span class="badge">{{ p.actor_type === 'user' ? 'عضو' : 'مهمان' }}</span>
                <div class="muted">{{ p.payment_method === 'card_transfer' ? 'کارت به کارت' : 'درگاه' }}</div>
              </td>
              <td>{{ p.target_title }}</td>
              <td>{{ fmt(p.amount_toman) }} تومان</td>
              <td>
                <template v-if="p.receipt_image_url">
                  <a :href="p.receipt_image_url" target="_blank" style="color: var(--accent)">مشاهده فیش ↗</a>
                  <div v-if="p.receipt_analysis" class="muted" style="font-size: 0.76rem">
                    ریسک: {{ p.receipt_analysis.risk_score }}/100
                    <span v-if="p.receipt_analysis.warnings?.length"> — {{ p.receipt_analysis.warnings[0] }}</span>
                  </div>
                </template>
                <span v-else class="muted">—</span>
              </td>
              <td>
                <span class="badge" :class="p.status === 'paid' ? 'badge-green' : p.status === 'failed' ? 'badge-red' : 'badge-blue'">
                  {{ p.status === 'pending_review' ? 'در انتظار تایید فیش' : p.status }}
                </span>
              </td>
              <td>
                <div v-if="p.status === 'pending_review'" style="display: flex; gap: 4px">
                  <button class="btn btn-primary btn-sm" title="تایید فیش" @click="reviewPayment(p.id, 'approve')"><Check :size="14" /></button>
                  <button class="btn btn-danger btn-sm" title="رد فیش" @click="reviewPayment(p.id, 'reject')"><X :size="14" /></button>
                </div>
                <span v-else class="muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </AdminLayout>
</template>

<style scoped>
.page-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
</style>
