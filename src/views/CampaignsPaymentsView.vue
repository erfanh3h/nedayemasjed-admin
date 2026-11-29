<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Download, Plus, Trash2 } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CampaignItem, PaymentItem } from '../types'

const campaigns = ref<CampaignItem[]>([])
const payments = ref<PaymentItem[]>([])
const showForm = ref(false)
const statusFilter = ref('')
const actorFilter = ref('')

const form = reactive({
  title: '',
  description: '',
  category: 'charity' as CampaignItem['category'],
  goal_amount_toman: 10000000,
  allow_guest: true,
  is_active: true,
  is_featured: true,
})

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

async function loadAll() {
  const [cRes, pRes] = await Promise.all([
    AdminApi.getCampaigns(),
    AdminApi.getPayments({ status: statusFilter.value || undefined, actor_type: actorFilter.value || undefined }),
  ])
  campaigns.value = cRes.items
  payments.value = pRes.items
}

async function createCampaign() {
  await AdminApi.createCampaign({ ...form })
  adminStore.toast('پویش جدید ایجاد شد.', 'success')
  showForm.value = false
  form.title = ''
  form.description = ''
  await loadAll()
}

async function deleteCampaign(id: string) {
  await AdminApi.deleteCampaign(id)
  adminStore.toast('پویش حذف شد.', 'info')
  await loadAll()
}

function downloadCsv() {
  AdminApi.downloadAuthenticatedFile('/api/admin/reports/payments.csv', 'nedayemasjed-payments.csv')
}

onMounted(loadAll)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <h1 style="margin: 0">پویش‌های نذورات و تراکنش‌های پرداخت</h1>
      <div style="display: flex; gap: 8px">
        <button class="btn btn-outline" @click="downloadCsv"><Download :size="16" /> خروجی CSV</button>
        <button class="btn btn-accent" @click="showForm = !showForm"><Plus :size="16" /> پویش جدید</button>
      </div>
    </div>

    <div v-if="showForm" class="card" style="margin-bottom: 20px">
      <form class="grid-2" @submit.prevent="createCampaign">
        <div class="field"><label>عنوان پویش *</label><input v-model="form.title" class="input" required /></div>
        <div class="field"><label>مبلغ هدف (تومان)</label><input v-model.number="form.goal_amount_toman" type="number" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>توضیحات</label><textarea v-model="form.description" class="textarea" rows="2" /></div>
        <div style="display: flex; gap: 14px">
          <label><input v-model="form.allow_guest" type="checkbox" /> مجاز برای مهمان</label>
          <label><input v-model="form.is_active" type="checkbox" /> فعال</label>
        </div>
        <div><button type="submit" class="btn btn-primary">ثبت پویش</button></div>
      </form>
    </div>

    <div class="card table-wrap" style="margin-bottom: 20px">
      <h3 style="margin-top: 0">پویش‌ها و صندوق‌ها</h3>
      <table>
        <thead><tr><th>عنوان</th><th>جمع‌آوری‌شده</th><th>هدف</th><th>مهمان</th><th>حذف</th></tr></thead>
        <tbody>
          <tr v-for="c in campaigns" :key="c.id">
            <td><strong>{{ c.title }}</strong></td>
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
        <h3 style="margin: 0">تراکنش‌های پرداخت</h3>
        <div style="display: flex; gap: 8px">
          <select v-model="statusFilter" class="select" @change="loadAll">
            <option value="">همه وضعیت‌ها</option>
            <option value="paid">موفق</option>
            <option value="pending">در انتظار</option>
            <option value="failed">ناموفق</option>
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
          <thead><tr><th>کد پیگیری</th><th>پرداخت‌کننده</th><th>موبایل</th><th>نوع</th><th>موضوع</th><th>مبلغ</th><th>وضعیت</th></tr></thead>
          <tbody>
            <tr v-for="p in payments" :key="p.id">
              <td dir="ltr">{{ p.tracking_code }}</td>
              <td>{{ p.full_name }}</td>
              <td dir="ltr">{{ p.mobile }}</td>
              <td><span class="badge">{{ p.actor_type === 'user' ? 'عضو' : 'مهمان' }}</span></td>
              <td>{{ p.target_title }}</td>
              <td>{{ fmt(p.amount_toman) }} تومان</td>
              <td><span class="badge" :class="p.status === 'paid' ? 'badge-green' : p.status === 'failed' ? 'badge-red' : ''">{{ p.status }}</span></td>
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
