<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { Banknote, CheckCircle2, Plus, ShieldCheck, X } from 'lucide-vue-next'
import PersianDatePicker from './PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CampaignItem } from '../types'

const PRESET_AMOUNTS = [
  { value: 50_000, label: '۵۰ هزار' },
  { value: 100_000, label: '۱۰۰ هزار' },
  { value: 200_000, label: '۲۰۰ هزار' },
  { value: 500_000, label: '۵۰۰ هزار' },
  { value: 1_000_000, label: '۱ میلیون' },
  { value: 2_000_000, label: '۲ میلیون' },
]

const campaigns = ref<CampaignItem[]>([])
const loadingCampaigns = ref(false)
const submitting = ref(false)
const sessionSavedCount = ref(0)
const showDonorExtra = ref(false)

const form = reactive({
  target_id: '',
  amount_toman: 100_000,
  payment_date: '',
  donor_name: '',
  donor_mobile: '',
  receipt_number: '',
  description: '',
})

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

function getRemaining(c: CampaignItem): number | null {
  if (typeof c.remaining_amount_toman === 'number') return Math.max(0, c.remaining_amount_toman)
  if (c.is_unlimited || !c.goal_amount_toman || c.goal_amount_toman <= 0) return null
  const used = (c.collected_amount_toman || 0) + (c.reserved_amount_toman || 0)
  return Math.max(0, c.goal_amount_toman - used)
}

function isCampaignFull(c: CampaignItem): boolean {
  if (c.is_completed) return true
  const rem = getRemaining(c)
  return rem !== null && rem <= 0
}

const activeCampaigns = computed(() => campaigns.value.filter((c) => c.is_active !== false))
const selectedCampaign = computed(() => campaigns.value.find((c) => c.id === form.target_id) || null)
const selectedRemaining = computed(() => (selectedCampaign.value ? getRemaining(selectedCampaign.value) : null))
const selectedIsFull = computed(() => (selectedCampaign.value ? isCampaignFull(selectedCampaign.value) : false))
const exceedsRemaining = computed(
  () =>
    selectedRemaining.value !== null &&
    selectedRemaining.value > 0 &&
    Number(form.amount_toman || 0) > selectedRemaining.value,
)

async function loadCampaigns() {
  loadingCampaigns.value = true
  try {
    const res = await AdminApi.getCampaigns()
    campaigns.value = res.items || []
    const currentValid = campaigns.value.some((c) => c.id === form.target_id && !isCampaignFull(c))
    if (!currentValid) {
      const firstOpen = activeCampaigns.value.find((c) => !isCampaignFull(c)) || activeCampaigns.value[0]
      form.target_id = firstOpen?.id || ''
    }
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در دریافت فهرست پویش‌ها', 'error')
  } finally {
    loadingCampaigns.value = false
  }
}

function resetEntry(keepTarget = true) {
  if (!keepTarget) {
    const firstOpen = activeCampaigns.value.find((c) => !isCampaignFull(c)) || activeCampaigns.value[0]
    form.target_id = firstOpen?.id || ''
  }
  form.amount_toman = 100_000
  form.donor_name = ''
  form.donor_mobile = ''
  form.receipt_number = ''
  form.description = ''
}

function setAmount(val: number) {
  form.amount_toman = val
}

async function submitCash(keepOpen: boolean) {
  if (!form.target_id) {
    adminStore.toast('لطفاً پویش یا صندوق مقصد را انتخاب کنید.', 'error')
    return
  }
  if (selectedIsFull.value) {
    adminStore.toast('سقف مالی این پویش تکمیل شده است. لطفاً پویش دیگری انتخاب کنید.', 'error')
    return
  }
  if (!form.amount_toman || form.amount_toman < 1000) {
    adminStore.toast('مبلغ پرداختی باید حداقل ۱٬۰۰۰ تومان باشد.', 'error')
    return
  }
  if (exceedsRemaining.value && selectedRemaining.value !== null) {
    adminStore.toast(
      `مبلغ واردشده بیشتر از ظرفیت باقیمانده پویش (${fmt(selectedRemaining.value)} تومان) است.`,
      'error',
    )
    return
  }

  submitting.value = true
  try {
    await AdminApi.recordCashPayment({
      target_id: form.target_id,
      amount_toman: Number(form.amount_toman),
      donor_name: form.donor_name.trim(),
      donor_mobile: form.donor_mobile.trim(),
      receipt_number: form.receipt_number.trim(),
      description: form.description.trim() || 'دریافت حضوری در مسجد',
      payment_date: form.payment_date || undefined,
      is_anonymous_public: false,
    })
    sessionSavedCount.value += 1
    adminStore.notifyFinanceUpdated()
    adminStore.toast(`پرداخت نقدی ${fmt(form.amount_toman)} تومان با موفقیت ثبت شد.`, 'success')
    if (keepOpen) {
      resetEntry(true)
      await loadCampaigns()
    } else {
      resetEntry(false)
      adminStore.closeQuickCash()
    }
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ثبت پرداخت نقدی', 'error')
  } finally {
    submitting.value = false
  }
}

watch(
  () => adminStore.quickCashOpen,
  (open) => {
    if (open) {
      sessionSavedCount.value = 0
      loadCampaigns()
    }
  },
)

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && adminStore.quickCashOpen && !submitting.value) {
    adminStore.closeQuickCash()
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="adminStore.quickCashOpen"
      class="qcash-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qcash-title"
      @click.self="adminStore.closeQuickCash()"
    >
      <div class="qcash-dialog">
        <div class="qcash-head">
          <div class="qcash-title-wrap">
            <span class="qcash-icon"><Banknote :size="19" /></span>
            <div>
              <h2 id="qcash-title" class="qcash-title">ثبت سریع پرداخت نقدی</h2>
              <p class="qcash-sub">ثبت دریافت حضوری نذورات، صدقات و کمک‌های نقدی در مسجد</p>
            </div>
          </div>
          <button
            type="button"
            class="qcash-close"
            aria-label="بستن پنجره پرداخت نقدی"
            @click="adminStore.closeQuickCash()"
          >
            <X :size="18" />
          </button>
        </div>

        <div v-if="sessionSavedCount > 0" class="qcash-saved-bar">
          <CheckCircle2 :size="15" />
          <span class="tabular">تا این لحظه {{ fmt(sessionSavedCount) }} پرداخت نقدی در این نشست ثبت شد.</span>
        </div>

        <form class="qcash-body" @submit.prevent="submitCash(false)">
          <div class="field">
            <label for="qcash-campaign">پویش یا صندوق مقصد *</label>
            <select
              id="qcash-campaign"
              v-model="form.target_id"
              class="select"
              :disabled="loadingCampaigns"
              required
            >
              <option value="" disabled>
                {{ loadingCampaigns ? 'در حال دریافت پویش‌ها...' : 'انتخاب پویش یا صندوق' }}
              </option>
              <option
                v-for="c in activeCampaigns"
                :key="c.id"
                :value="c.id"
                :disabled="isCampaignFull(c)"
              >
                {{ c.title }}
                <template v-if="isCampaignFull(c)"> (تکمیل‌شده)</template>
                <template v-else-if="getRemaining(c) !== null">
                  — باقیمانده: {{ fmt(getRemaining(c) || 0) }} تومان
                </template>
              </option>
            </select>
            <div v-if="selectedCampaign && selectedRemaining !== null" class="qcash-cap-row tabular">
              <span v-if="selectedIsFull" class="qcash-cap-warn">سقف این پویش تکمیل شده است.</span>
              <span v-else class="muted">
                ظرفیت باقیمانده پویش: <strong>{{ fmt(selectedRemaining) }} تومان</strong>
              </span>
              <button
                v-if="exceedsRemaining && selectedRemaining > 0"
                type="button"
                class="qcash-cap-btn"
                @click="setAmount(selectedRemaining)"
              >
                تنظیم روی سقف باقیمانده
              </button>
            </div>
          </div>

          <div class="field">
            <label for="qcash-amount">مبلغ دریافتی (تومان) *</label>
            <div class="qcash-presets" role="group" aria-label="مبالغ پیشنهادی سریع">
              <button
                v-for="preset in PRESET_AMOUNTS"
                :key="preset.value"
                type="button"
                class="qcash-preset-btn"
                :class="{ active: Number(form.amount_toman) === preset.value }"
                :disabled="selectedRemaining !== null && preset.value > selectedRemaining"
                @click="setAmount(preset.value)"
              >
                {{ preset.label }}
              </button>
            </div>
            <div class="qcash-amount-row">
              <input
                id="qcash-amount"
                v-model.number="form.amount_toman"
                type="number"
                min="1000"
                step="1000"
                class="input qcash-amount-input tabular"
                dir="ltr"
                required
              />
              <span class="qcash-amount-preview tabular">{{ fmt(form.amount_toman || 0) }} تومان</span>
            </div>
            <p v-if="exceedsRemaining" class="qcash-cap-warn" style="margin: 2px 0 0">
              مبلغ واردشده از باقیمانده پویش بیشتر است.
            </p>
          </div>

          <div class="qcash-two-col">
            <div class="field">
              <label>تاریخ دریافت (شمسی)</label>
              <PersianDatePicker
                v-model="form.payment_date"
                mode="iso"
                placeholder="امروز (پیش‌فرض)"
              />
            </div>
            <div class="field">
              <label for="qcash-receipt">شماره قبض کاغذی (اختیاری)</label>
              <input
                id="qcash-receipt"
                v-model="form.receipt_number"
                class="input"
                dir="ltr"
                placeholder="مثلاً 1042"
              />
            </div>
          </div>

          <div class="qcash-toggle-row">
            <button type="button" class="qcash-link-toggle" @click="showDonorExtra = !showDonorExtra">
              <Plus :size="14" :class="{ rotated: showDonorExtra }" />
              <span>{{ showDonorExtra ? 'بستن مشخصات خیر و توضیحات' : 'افزودن نام خیر، موبایل یا توضیحات (اختیاری)' }}</span>
            </button>
          </div>

          <div v-if="showDonorExtra" class="qcash-extra-box">
            <div class="qcash-two-col">
              <div class="field">
                <label for="qcash-name">نام خیر (محرمانه در پنل)</label>
                <input
                  id="qcash-name"
                  v-model="form.donor_name"
                  class="input"
                  placeholder="پیش‌فرض: خیر محترم (پرداخت حضوری)"
                />
              </div>
              <div class="field">
                <label for="qcash-mobile">شماره موبایل خیر</label>
                <input
                  id="qcash-mobile"
                  v-model="form.donor_mobile"
                  class="input"
                  dir="ltr"
                  placeholder="09..."
                />
              </div>
            </div>
            <div class="field">
              <label for="qcash-desc">توضیحات</label>
              <input
                id="qcash-desc"
                v-model="form.description"
                class="input"
                placeholder="دریافت حضوری در مسجد"
              />
            </div>
          </div>

          <div class="qcash-privacy">
            <ShieldCheck :size="15" />
            <span>نام پرداخت‌کنندگان در سایت عمومی نمایش داده نمی‌شود و فقط در آمار تجمیعی محاسبه می‌گردد.</span>
          </div>

          <div class="qcash-actions">
            <button
              type="submit"
              class="btn btn-primary"
              :disabled="submitting || selectedIsFull || exceedsRemaining"
            >
              <Banknote :size="16" />
              <span>{{ submitting ? 'در حال ثبت...' : 'ثبت قطعی پرداخت نقدی' }}</span>
            </button>
            <button
              type="button"
              class="btn btn-outline"
              :disabled="submitting || selectedIsFull || exceedsRemaining"
              @click="submitCash(true)"
            >
              <Plus :size="15" />
              <span>ثبت و مورد بعدی</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.qcash-backdrop {
  position: fixed;
  inset: 0;
  z-index: 950;
  background: rgba(15, 23, 42, 0.56);
  backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  padding: 18px;
  overflow-y: auto;
}

.qcash-dialog {
  width: 100%;
  max-width: 560px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 18px;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24);
  overflow: hidden;
}

.qcash-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-surface-2);
}

.qcash-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}

.qcash-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--primary-soft);
  color: var(--primary);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.qcash-title {
  margin: 0;
  font-size: 1.04rem;
  font-weight: 800;
  color: var(--text-primary);
}

.qcash-sub {
  margin: 3px 0 0;
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.qcash-close {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-secondary);
  display: grid;
  place-items: center;
  cursor: pointer;
}

.qcash-close:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.qcash-saved-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 20px;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 0.82rem;
  font-weight: 700;
  border-bottom: 1px solid var(--border-subtle);
}

.qcash-body {
  padding: 18px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.qcash-presets {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
  margin-bottom: 6px;
}

.qcash-preset-btn {
  padding: 7px 8px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-primary);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.14s ease, background-color 0.14s ease, color 0.14s ease;
}

.qcash-preset-btn:hover:not(:disabled) {
  border-color: var(--primary);
  color: var(--primary);
}

.qcash-preset-btn.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #ffffff;
}

.qcash-preset-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.qcash-amount-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.qcash-amount-input {
  flex: 1;
  font-size: 1rem;
  font-weight: 700;
}

.qcash-amount-preview {
  white-space: nowrap;
  font-size: 0.84rem;
  font-weight: 800;
  color: var(--primary);
  padding: 6px 10px;
  border-radius: 9px;
  background: var(--primary-soft);
}

.qcash-cap-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 0.78rem;
  margin-top: 2px;
}

.qcash-cap-warn {
  color: var(--danger);
  font-weight: 700;
  font-size: 0.78rem;
}

.qcash-cap-btn {
  border: none;
  background: transparent;
  color: var(--primary);
  font-weight: 700;
  font-size: 0.78rem;
  cursor: pointer;
  text-decoration: underline;
  padding: 0;
}

.qcash-two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.qcash-toggle-row {
  display: flex;
  align-items: center;
}

.qcash-link-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  color: var(--primary);
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  padding: 2px 0;
}

.qcash-link-toggle .rotated {
  transform: rotate(45deg);
}

.qcash-extra-box {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  border-radius: 12px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-subtle);
}

.qcash-privacy {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.78rem;
  color: var(--text-secondary);
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-subtle);
}

.qcash-privacy svg {
  color: var(--primary);
  flex-shrink: 0;
}

.qcash-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 4px;
}

.qcash-actions .btn-primary {
  flex: 1;
}

@media (max-width: 560px) {
  .qcash-two-col {
    grid-template-columns: 1fr;
  }
  .qcash-actions {
    flex-direction: column;
    align-items: stretch;
  }
  .qcash-amount-row {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
