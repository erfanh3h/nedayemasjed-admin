<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowUpLeft,
  Banknote,
  CalendarCheck2,
  Newspaper,
  Plus,
  ShieldCheck,
  CreditCard,
  Download,
  Inbox,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import { formatIsoToJalaliFull, formatIsoToJalaliShort } from '../utils/jalali'
import type { ReportsOverview } from '../types'

const loading = ref(true)
const errorMsg = ref('')
const report = ref<ReportsOverview | null>(null)

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

function fmtShortToman(n: number) {
  const val = n || 0
  if (val >= 1_000_000) {
    const m = val / 1_000_000
    return `${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(m)} م`
  }
  if (val >= 1_000) {
    return `${new Intl.NumberFormat('fa-IR').format(Math.round(val / 1_000))} هـ`
  }
  return fmt(val)
}

const paymentActorTotal = computed(() => {
  if (!report.value) return 0
  return (report.value.actor_breakdown.payments.user || 0) + (report.value.actor_breakdown.payments.guest || 0)
})

const regActorTotal = computed(() => {
  if (!report.value) return 0
  return (report.value.actor_breakdown.registrations.user || 0) + (report.value.actor_breakdown.registrations.guest || 0)
})

function sharePct(part: number, total: number) {
  if (!total) return 0
  return Math.round((part / total) * 100)
}

const maxDailyRevenue = computed(() => {
  const rows = report.value?.daily_revenue || []
  return Math.max(1, ...rows.map((d) => d.amount_toman || 0))
})

async function loadData() {
  loading.value = true
  errorMsg.value = ''
  try {
    report.value = await AdminApi.getReportsOverview()
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'خطا در دریافت گزارش'
    errorMsg.value = msg
    adminStore.toast(msg, 'error')
  } finally {
    loading.value = false
  }
}

function downloadExcel() {
  AdminApi.downloadAuthenticatedFile('/api/admin/reports/payments.xlsx', 'nedayemasjed-payments.xlsx')
}

watch(() => adminStore.financeRefreshTick, () => {
  loadData()
})

onMounted(loadData)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">داشبورد و گزارش‌های تحلیلی</h1>
        <p class="page-subtitle">نمای یکپارچه مشارکت‌های مالی، ثبت‌نام رویدادها، کاربران و پیام‌های جدید</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="loadData">
          <RefreshCw :size="15" :class="{ spin: loading }" />
          <span>بروزرسانی</span>
        </button>
        <button
          v-if="adminStore.hasPermission('reports.export')"
          type="button"
          class="btn btn-accent btn-sm"
          @click="downloadExcel"
        >
          <Download :size="15" />
          <span>خروجی اکسل</span>
        </button>
      </div>
    </div>

    <!-- Fast Daily Operations Strip -->
    <section class="quick-ops-strip" aria-label="عملیات پرتکرار">
      <!-- Hidden for now: quick cash payment -->
      <button
        v-if="false && adminStore.hasAnyPermission(['payments.cash', 'payments.view'])"
        type="button"
        class="quick-op-card quick-op-primary"
        @click="adminStore.openQuickCash()"
      >
        <span class="quick-op-icon"><Banknote :size="18" /></span>
        <span class="quick-op-text">
          <strong>ثبت پرداخت نقدی</strong>
          <small>دریافت حضوری نذورات و صندوق</small>
        </span>
      </button>

      <RouterLink
        v-if="adminStore.hasAnyPermission(['payments.view', 'campaigns.manage'])"
        to="/finance"
        class="quick-op-card"
      >
        <span class="quick-op-icon"><Wallet :size="18" /></span>
        <span class="quick-op-text">
          <strong>نذورات و بررسی فیش‌ها</strong>
          <small>تایید کارت به کارت و پویش‌ها</small>
        </span>
      </RouterLink>

      <RouterLink
        v-if="adminStore.hasAnyPermission(['events.manage', 'registrations.manage'])"
        to="/events"
        class="quick-op-card"
      >
        <span class="quick-op-icon"><Plus :size="18" /></span>
        <span class="quick-op-text">
          <strong>رویدادها و ثبت‌نام‌ها</strong>
          <small>ایجاد برنامه و مدیریت شرکت‌کنندگان</small>
        </span>
      </RouterLink>

      <RouterLink
        v-if="adminStore.hasPermission('posts.manage')"
        to="/news"
        class="quick-op-card"
      >
        <span class="quick-op-icon"><Newspaper :size="18" /></span>
        <span class="quick-op-text">
          <strong>اخبار و اطلاعیه‌ها</strong>
          <small>انتشار گزارش و اطلاعیه جدید</small>
        </span>
      </RouterLink>

      <RouterLink
        v-if="adminStore.hasPermission('admins.manage')"
        to="/system"
        class="quick-op-card"
      >
        <span class="quick-op-icon"><ShieldCheck :size="18" /></span>
        <span class="quick-op-text">
          <strong>مدیران و سطوح دسترسی</strong>
          <small>مدیریت نقش‌ها و مجوزهای پنل</small>
        </span>
      </RouterLink>
    </section>

    <div v-if="loading" class="skeleton-stack">
      <div class="grid-kpis">
        <div v-for="i in 5" :key="i" class="skeleton" style="height: 112px" />
      </div>
      <div class="grid-2" style="margin-top: 20px">
        <div class="skeleton" style="height: 240px" />
        <div class="skeleton" style="height: 240px" />
      </div>
    </div>

    <div v-else-if="errorMsg" class="card empty-box">
      <div class="empty-box-title">خطا در دریافت داده‌های داشبورد</div>
      <p class="muted" style="margin: 0">{{ errorMsg }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top: 8px" @click="loadData">
        تلاش مجدد
      </button>
    </div>

    <template v-else-if="report">
      <!-- KPI Strip -->
      <section class="grid-kpis" aria-label="شاخص‌های کلیدی">
        <div v-if="adminStore.hasPermission('reports.view')" class="card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">کل نذورات و درآمد تاییدشده</span>
            <span class="kpi-icon kpi-icon-accent"><Wallet :size="17" /></span>
          </div>
          <div class="kpi-value tabular">{{ fmt(report.kpis.total_revenue_toman) }} <span class="kpi-unit">تومان</span></div>
          <RouterLink v-if="adminStore.hasAnyPermission(['campaigns.manage', 'payments.view'])" to="/finance" class="kpi-link">
            <span>مدیریت نذورات و فیش‌ها</span>
            <ArrowUpLeft :size="14" />
          </RouterLink>
        </div>

        <div v-if="adminStore.hasPermission('reports.view')" class="card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">تراکنش‌های موفق</span>
            <span class="kpi-icon kpi-icon-primary"><CreditCard :size="17" /></span>
          </div>
          <div class="kpi-value tabular">{{ fmt(report.kpis.paid_transactions_count) }}</div>
          <span class="kpi-hint">پرداخت تاییدشده در سامانه</span>
        </div>

        <div class="card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">ثبت‌نام‌های تاییدشده رویداد</span>
            <span class="kpi-icon kpi-icon-info"><CalendarCheck2 :size="17" /></span>
          </div>
          <div class="kpi-value tabular">{{ fmt(report.kpis.confirmed_registrations_count) }}</div>
          <RouterLink v-if="adminStore.hasAnyPermission(['events.manage', 'registrations.manage'])" to="/events" class="kpi-link">
            <span>مشاهده رویدادها</span>
            <ArrowUpLeft :size="14" />
          </RouterLink>
        </div>

        <div class="card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">کاربران عضو وب‌سایت</span>
            <span class="kpi-icon kpi-icon-primary"><Users :size="17" /></span>
          </div>
          <div class="kpi-value tabular">{{ fmt(report.kpis.users_count) }}</div>
          <RouterLink v-if="adminStore.hasPermission('users.manage')" to="/users" class="kpi-link">
            <span>فهرست اعضا</span>
            <ArrowUpLeft :size="14" />
          </RouterLink>
        </div>

        <div class="card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">پیام‌های جدید در انتظار بررسی</span>
            <span class="kpi-icon kpi-icon-accent"><Inbox :size="17" /></span>
          </div>
          <div class="kpi-value tabular">{{ fmt(report.kpis.new_submissions_count) }}</div>
          <RouterLink v-if="adminStore.hasPermission('submissions.manage')" to="/community" class="kpi-link">
            <span>پاسخگویی به پیام‌ها</span>
            <ArrowUpLeft :size="14" />
          </RouterLink>
        </div>
      </section>

      <!-- Middle Row: Actor Breakdown & Campaign Progress -->
      <section class="grid-2" style="margin-top: 20px">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">تفکیک مشارکت اعضا در برابر مهمانان</h2>
              <p class="card-desc">مقایسه سهم کاربران عضو و مهمان در پرداخت‌ها و ثبت‌نام‌ها</p>
            </div>
          </div>

          <div class="ratio-block">
            <div class="ratio-meta">
              <span class="ratio-heading">تراکنش‌های پرداخت</span>
              <span class="muted tabular">مجموع: {{ fmt(paymentActorTotal) }} مورد</span>
            </div>
            <div class="ratio-track" role="img" aria-label="نسبت پرداخت اعضا به مهمانان">
              <div
                class="ratio-seg ratio-primary"
                :style="{ width: `${sharePct(report.actor_breakdown.payments.user, paymentActorTotal)}%` }"
              />
              <div
                class="ratio-seg ratio-accent"
                :style="{ width: `${sharePct(report.actor_breakdown.payments.guest, paymentActorTotal)}%` }"
              />
            </div>
            <div class="ratio-legend">
              <div class="legend-item">
                <span class="legend-swatch swatch-primary" />
                <span>کاربران عضو: <strong class="tabular">{{ fmt(report.actor_breakdown.payments.user) }}</strong> ({{ sharePct(report.actor_breakdown.payments.user, paymentActorTotal) }}٪)</span>
              </div>
              <div class="legend-item">
                <span class="legend-swatch swatch-accent" />
                <span>کاربران مهمان: <strong class="tabular">{{ fmt(report.actor_breakdown.payments.guest) }}</strong> ({{ sharePct(report.actor_breakdown.payments.guest, paymentActorTotal) }}٪)</span>
              </div>
            </div>
          </div>

          <div class="ratio-block" style="margin-top: 22px; padding-top: 18px; border-top: 1px solid var(--border-subtle)">
            <div class="ratio-meta">
              <span class="ratio-heading">ثبت‌نام رویدادها</span>
              <span class="muted tabular">مجموع: {{ fmt(regActorTotal) }} نفر</span>
            </div>
            <div class="ratio-track" role="img" aria-label="نسبت ثبت‌نام اعضا به مهمانان">
              <div
                class="ratio-seg ratio-info"
                :style="{ width: `${sharePct(report.actor_breakdown.registrations.user, regActorTotal)}%` }"
              />
              <div
                class="ratio-seg ratio-accent"
                :style="{ width: `${sharePct(report.actor_breakdown.registrations.guest, regActorTotal)}%` }"
              />
            </div>
            <div class="ratio-legend">
              <div class="legend-item">
                <span class="legend-swatch swatch-info" />
                <span>اعضا: <strong class="tabular">{{ fmt(report.actor_breakdown.registrations.user) }}</strong> ({{ sharePct(report.actor_breakdown.registrations.user, regActorTotal) }}٪)</span>
              </div>
              <div class="legend-item">
                <span class="legend-swatch swatch-accent" />
                <span>مهمانان: <strong class="tabular">{{ fmt(report.actor_breakdown.registrations.guest) }}</strong> ({{ sharePct(report.actor_breakdown.registrations.guest, regActorTotal) }}٪)</span>
              </div>
            </div>
          </div>
        </div>

        <div v-if="adminStore.hasPermission('reports.view')" class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">پیشرفت پویش‌های نذورات</h2>
              <p class="card-desc">درصد تحقق اهداف مالی پویش‌های فعال و غیرفعال</p>
            </div>
            <RouterLink v-if="adminStore.hasAnyPermission(['campaigns.manage', 'payments.view'])" to="/finance" class="btn btn-outline btn-sm">مدیریت پویش‌ها</RouterLink>
          </div>

          <div v-if="!(report.campaigns && report.campaigns.length)" class="empty-box" style="padding: 24px">
            <span class="muted">هنوز پویشی تعریف نشده است.</span>
          </div>

          <div v-else class="camp-list">
            <div v-for="c in report.campaigns" :key="c.id" class="camp-item">
              <div class="camp-top">
                <span class="camp-name">{{ c.title }}</span>
                <span class="camp-pct tabular">{{ c.progress_percent }}٪</span>
              </div>
              <div class="bar-bg">
                <div class="bar-fg" :style="{ width: `${Math.min(100, c.progress_percent)}%` }" />
              </div>
              <div class="camp-sub tabular">
                <span>جمع‌آوری‌شده: <strong>{{ fmt(c.collected_amount_toman) }}</strong> تومان</span>
                <span v-if="c.goal_amount_toman">هدف: {{ fmt(c.goal_amount_toman) }} تومان</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Daily Revenue Chart & Table -->
      <section v-if="adminStore.hasPermission('reports.view')" class="card" style="margin-top: 20px">
        <div class="card-header">
          <div>
            <h2 class="card-title">
              <TrendingUp :size="17" />
              <span>روند و گزارش مالی روزانه</span>
            </h2>
            <p class="card-desc">تجمیع تراکنش‌های تاییدشده به تفکیک روز</p>
          </div>
          <span class="muted tabular">{{ fmt(report.daily_revenue.length) }} روز دارای تراکنش</span>
        </div>

        <div v-if="report.daily_revenue.length" class="chart-bars" aria-label="نمودار میله‌ای درآمد روزانه">
          <div
            v-for="d in report.daily_revenue.slice(-14)"
            :key="d.date"
            class="chart-col"
            :title="`${d.date}: ${fmt(d.amount_toman)} تومان (${fmt(d.count)} تراکنش)`"
          >
            <div class="chart-val tabular">{{ fmtShortToman(d.amount_toman) }}</div>
            <div class="chart-bar-wrap">
              <div
                class="chart-bar"
                :style="{ height: `${Math.max(8, Math.round((d.amount_toman / maxDailyRevenue) * 100))}%` }"
              />
            </div>
            <div class="chart-date tabular">{{ formatIsoToJalaliShort(d.date) }}</div>
          </div>
        </div>

        <div class="table-wrap" style="margin-top: 12px">
          <table>
            <thead>
              <tr>
                <th>تاریخ</th>
                <th>تعداد تراکنش</th>
                <th>مجموع مبلغ (تومان)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in report.daily_revenue" :key="d.date">
                <td class="tabular">{{ formatIsoToJalaliFull(d.date) }}</td>
                <td class="tabular">{{ fmt(d.count) }} مورد</td>
                <td class="tabular"><strong>{{ fmt(d.amount_toman) }}</strong> تومان</td>
              </tr>
              <tr v-if="report.daily_revenue.length === 0">
                <td colspan="3">
                  <div class="empty-box" style="padding: 24px">
                    <span class="muted">هنوز تراکنش تاییدشده‌ای ثبت نشده است.</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </AdminLayout>
</template>

<style scoped>
.spin {
  animation: spin-anim 0.8s linear infinite;
}

@keyframes spin-anim {
  to {
    transform: rotate(360deg);
  }
}

.kpi-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 20px;
}

.kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.kpi-label {
  font-size: 0.81rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.kpi-icon {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.kpi-icon-primary {
  background: var(--primary-soft);
  color: var(--primary);
}

.kpi-icon-accent {
  background: var(--accent-soft);
  color: var(--accent);
}

.kpi-icon-info {
  background: var(--info-soft);
  color: var(--info);
}

.kpi-value {
  font-size: clamp(1.22rem, 1.45vw, 1.5rem);
  font-weight: 800;
  line-height: 1.25;
  color: var(--text-primary);
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 5px;
}

.kpi-unit {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.kpi-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--primary);
  margin-top: auto;
}

.kpi-link:hover {
  text-decoration: underline;
}

.kpi-hint {
  font-size: 0.78rem;
  color: var(--text-tertiary);
  margin-top: auto;
}

.ratio-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ratio-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.ratio-heading {
  font-weight: 700;
  font-size: 0.9rem;
}

.ratio-track {
  height: 10px;
  border-radius: 999px;
  background: var(--bg-surface-2);
  overflow: hidden;
  display: flex;
  gap: 2px;
}

.ratio-seg {
  height: 100%;
  transition: width 0.35s ease;
}

.ratio-primary {
  background: var(--primary);
}

.ratio-info {
  background: var(--info);
}

.ratio-accent {
  background: var(--accent);
}

.ratio-legend {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 0.82rem;
  color: var(--text-secondary);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.legend-swatch {
  width: 9px;
  height: 9px;
  border-radius: 3px;
  display: inline-block;
}

.swatch-primary {
  background: var(--primary);
}

.swatch-info {
  background: var(--info);
}

.swatch-accent {
  background: var(--accent);
}

.camp-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.camp-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.camp-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.camp-name {
  font-weight: 700;
  font-size: 0.88rem;
}

.camp-pct {
  font-weight: 800;
  font-size: 0.82rem;
  color: var(--primary);
}

.bar-bg {
  height: 8px;
  background: var(--bg-surface-2);
  border-radius: 99px;
  overflow: hidden;
}

.bar-fg {
  height: 100%;
  background: linear-gradient(90deg, var(--primary), var(--accent));
  border-radius: 99px;
  transition: width 0.35s ease;
}

.camp-sub {
  display: flex;
  justify-content: space-between;
  font-size: 0.78rem;
  color: var(--text-secondary);
  flex-wrap: wrap;
  gap: 6px;
}

.chart-bars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(44px, 1fr));
  gap: 10px;
  align-items: end;
  padding: 16px 8px 10px;
  border-radius: 12px;
  background: var(--bg-surface-2);
  margin-bottom: 16px;
}

.chart-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.chart-val {
  font-size: 0.7rem;
  color: var(--text-secondary);
  white-space: nowrap;
}

.chart-bar-wrap {
  width: 100%;
  max-width: 28px;
  height: 100px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.chart-bar {
  width: 100%;
  border-radius: 6px 6px 2px 2px;
  background: linear-gradient(180deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 55%, var(--accent)) 100%);
  transition: height 0.3s ease;
}

.chart-date {
  font-size: 0.72rem;
  color: var(--text-tertiary);
}

.quick-ops-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.quick-op-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 15px;
  border-radius: 13px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-primary);
  text-align: right;
  cursor: pointer;
  transition: border-color 0.14s ease, transform 0.14s ease, background-color 0.14s ease;
}

.quick-op-card:hover {
  border-color: var(--primary);
  transform: translateY(-1px);
}

.quick-op-primary {
  background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 12%, var(--bg-surface)) 0%, var(--bg-surface) 100%);
  border-color: color-mix(in srgb, var(--primary) 42%, var(--border));
}

.quick-op-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  color: var(--primary);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.quick-op-primary .quick-op-icon {
  background: var(--primary);
  color: #ffffff;
}

.quick-op-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.quick-op-text strong {
  font-size: 0.86rem;
  font-weight: 800;
  color: var(--text-primary);
}

.quick-op-text small {
  font-size: 0.74rem;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
