<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Download } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { ReportsOverview } from '../types'

const loading = ref(true)
const report = ref<ReportsOverview | null>(null)

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

async function loadData() {
  loading.value = true
  try {
    report.value = await AdminApi.getReportsOverview()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در دریافت گزارش', 'error')
  } finally {
    loading.value = false
  }
}

function downloadExcel() {
  AdminApi.downloadAuthenticatedFile('/api/admin/reports/payments.xlsx', 'nedayemasjed-payments.xlsx')
}

onMounted(loadData)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 style="margin: 0">داشبورد و گزارش‌های تحلیلی</h1>
        <p class="muted" style="margin: 4px 0 0">نمای کلی مشارکت‌های مالی، کاربران عضو، مهمان‌ها و رویدادها</p>
      </div>
      <button v-if="adminStore.hasPermission('reports.export')" class="btn btn-accent" @click="downloadExcel">
        <Download :size="16" /> خروجی اکسل پرداخت‌ها (XLSX)
      </button>
    </div>

    <div v-if="loading" class="card">در حال دریافت آمار...</div>
    <template v-else-if="report">
      <div class="grid-kpis">
        <div v-if="adminStore.hasPermission('reports.view')" class="card kpi">
          <span class="muted">کل درآمد و نذورات تاییدشده</span>
          <strong>{{ fmt(report.kpis.total_revenue_toman) }} تومان</strong>
        </div>
        <div v-if="adminStore.hasPermission('reports.view')" class="card kpi">
          <span class="muted">تراکنش‌های موفق</span>
          <strong>{{ fmt(report.kpis.paid_transactions_count) }}</strong>
        </div>
        <div class="card kpi">
          <span class="muted">ثبت‌نام‌های تاییدشده رویدادها</span>
          <strong>{{ fmt(report.kpis.confirmed_registrations_count) }}</strong>
        </div>
        <div class="card kpi">
          <span class="muted">کاربران عضو</span>
          <strong>{{ fmt(report.kpis.users_count) }}</strong>
        </div>
        <div class="card kpi">
          <span class="muted">پیام‌های جدید مهمان/کاربر</span>
          <strong>{{ fmt(report.kpis.new_submissions_count) }}</strong>
        </div>
      </div>

      <div class="grid-2" style="margin-top: 20px">
        <div class="card">
          <h3 style="margin-top: 0">تفکیک مشارکت عضو در برابر مهمان</h3>
          <div class="stat-row">
            <span>پرداخت‌های کاربران عضو:</span>
            <span class="badge badge-green">{{ fmt(report.actor_breakdown.payments.user) }}</span>
          </div>
          <div class="stat-row">
            <span>پرداخت‌های کاربران مهمان:</span>
            <span class="badge">{{ fmt(report.actor_breakdown.payments.guest) }}</span>
          </div>
          <div class="stat-row">
            <span>ثبت‌نام رویداد (اعضا):</span>
            <span class="badge badge-blue">{{ fmt(report.actor_breakdown.registrations.user) }}</span>
          </div>
          <div class="stat-row">
            <span>ثبت‌نام رویداد (مهمان):</span>
            <span class="badge">{{ fmt(report.actor_breakdown.registrations.guest) }}</span>
          </div>
        </div>

        <div v-if="adminStore.hasPermission('reports.view')" class="card">
          <h3 style="margin-top: 0">پیشرفت پویش‌های نذورات</h3>
          <div v-for="c in report.campaigns" :key="c.id" style="margin-bottom: 12px">
            <div style="display: flex; justify-content: space-between; font-size: 0.86rem">
              <span>{{ c.title }}</span>
              <span>{{ fmt(c.collected_amount_toman) }} تومان ({{ c.progress_percent }}%)</span>
            </div>
            <div class="bar-bg"><div class="bar-fg" :style="{ width: `${c.progress_percent}%` }" /></div>
          </div>
        </div>
      </div>

      <div v-if="adminStore.hasPermission('reports.view')" class="card" style="margin-top: 20px">
        <h3 style="margin-top: 0">گزارش مالی روزانه</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>تاریخ</th><th>تعداد تراکنش</th><th>مجموع مبلغ (تومان)</th></tr>
            </thead>
            <tbody>
              <tr v-for="d in report.daily_revenue" :key="d.date">
                <td dir="ltr">{{ d.date }}</td>
                <td>{{ fmt(d.count) }}</td>
                <td>{{ fmt(d.amount_toman) }}</td>
              </tr>
              <tr v-if="report.daily_revenue.length === 0">
                <td colspan="3" class="muted">هنوز تراکنش تاییدشده‌ای ثبت نشده است.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </AdminLayout>
</template>

<style scoped>
.page-head { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 20px; }
.kpi { display: flex; flex-direction: column; gap: 6px; }
.kpi strong { font-size: 1.35rem; color: var(--accent); }
.stat-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border-subtle); }
.bar-bg { height: 8px; background: var(--bg-input); border-radius: 99px; margin-top: 6px; overflow: hidden; }
.bar-fg { height: 100%; background: var(--primary); }
</style>
