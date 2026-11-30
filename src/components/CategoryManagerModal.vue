<script setup lang="ts">
import { ref, watch } from 'vue'
import { FolderPlus, Plus, Trash2, X } from 'lucide-vue-next'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CategoryItem } from '../types'

const props = defineProps<{
  open: boolean
  scope: 'news' | 'events' | 'charity'
  categories: CategoryItem[]
}>()

const emit = defineEmits<{
  'update:open': [val: boolean]
  changed: [created?: CategoryItem]
}>()

const label = ref('')
const saving = ref(false)
const deletingId = ref<string | null>(null)

const scopeTitleMap: Record<string, string> = {
  news: 'اخبار و اطلاعیه‌ها',
  events: 'رویدادها و مراسمات',
  charity: 'پویش‌های نذورات و خیریه',
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) label.value = ''
  },
)

async function addCategory() {
  const clean = label.value.trim()
  if (clean.length < 2) {
    adminStore.toast('نام دسته‌بندی باید حداقل ۲ کاراکتر باشد.', 'error')
    return
  }
  saving.value = true
  try {
    const created = await AdminApi.createCategory({ scope: props.scope, label: clean })
    label.value = ''
    adminStore.toast(`دسته‌بندی «${created.label}» اضافه شد.`, 'success')
    emit('changed', created)
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ایجاد دسته‌بندی', 'error')
  } finally {
    saving.value = false
  }
}

async function removeCategory(cat: CategoryItem) {
  if (cat.is_builtin) return
  deletingId.value = cat.id
  try {
    await AdminApi.deleteCategory(cat.id)
    adminStore.toast(`دسته‌بندی «${cat.label}» حذف شد.`, 'info')
    emit('changed')
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در حذف دسته‌بندی', 'error')
  } finally {
    deletingId.value = null
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="cat-overlay" @click.self="emit('update:open', false)">
      <div class="cat-modal card" role="dialog" aria-modal="true" aria-label="مدیریت دسته‌بندی‌ها">
        <div class="cat-modal-head">
          <div style="display: flex; align-items: center; gap: 10px">
            <div class="cat-head-ico"><FolderPlus :size="18" /></div>
            <div>
              <h3 style="margin: 0; font-size: 1rem">مدیریت دسته‌بندی‌های {{ scopeTitleMap[scope] }}</h3>
              <div class="muted text-sm">دسته‌بندی‌های جدید بلافاصله در پنل مدیریت و فیلترهای سایت نمایش داده می‌شوند.</div>
            </div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm btn-icon" aria-label="بستن" @click="emit('update:open', false)">
            <X :size="16" />
          </button>
        </div>

        <form class="cat-add-form" @submit.prevent="addCategory">
          <input
            v-model="label"
            class="input"
            placeholder="نام دسته‌بندی جدید (مثلاً: مناسبت‌های ماه رمضان)..."
            maxlength="60"
            required
          />
          <button type="submit" class="btn btn-primary" :disabled="saving">
            <Plus :size="15" />
            <span>{{ saving ? 'در حال ثبت...' : 'افزودن دسته' }}</span>
          </button>
        </form>

        <div class="cat-list">
          <div v-for="cat in categories" :key="cat.id" class="cat-row">
            <div style="display: flex; align-items: center; gap: 8px">
              <strong>{{ cat.label }}</strong>
              <span v-if="cat.is_builtin" class="badge badge-neutral">پیش‌فرض</span>
              <span v-else class="badge badge-green">سفارشی</span>
            </div>
            <button
              v-if="!cat.is_builtin"
              type="button"
              class="btn btn-danger btn-sm btn-icon"
              :disabled="deletingId === cat.id"
              :aria-label="`حذف ${cat.label}`"
              @click="removeCategory(cat)"
            >
              <Trash2 :size="14" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.cat-overlay {
  position: fixed;
  inset: 0;
  z-index: 95;
  background: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(3px);
  display: grid;
  place-items: center;
  padding: 16px;
}

.cat-modal {
  width: min(540px, 100%);
  max-height: 85vh;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.cat-modal-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.cat-head-ico {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--primary-soft);
  color: var(--primary);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.cat-add-form {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.cat-add-form .input {
  flex: 1 1 220px;
}

.cat-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 320px;
  overflow-y: auto;
  padding-top: 4px;
}

.cat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
}
</style>
