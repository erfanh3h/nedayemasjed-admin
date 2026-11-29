<script setup lang="ts">
import { computed, ref } from 'vue'
import { Image as ImageIcon, Link2, Trash2, Upload } from 'lucide-vue-next'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'

const props = withDefaults(
  defineProps<{
    modelValue: string
    category?: string
    title?: string
    label?: string
  }>(),
  {
    modelValue: '',
    category: 'covers',
    title: '',
    label: 'تصویر شاخص / کاور',
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const uploading = ref(false)
const showUrlInput = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)

const previewUrl = computed(() => {
  const url = (props.modelValue || '').trim()
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
  return base ? `${base}${url}` : url
})

function triggerPick() {
  fileInputRef.value?.click()
}

async function onFileSelected(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    adminStore.toast('لطفاً یک فایل تصویری معتبر (JPG, PNG, WEBP) انتخاب کنید.', 'error')
    input.value = ''
    return
  }
  uploading.value = true
  try {
    const res = await AdminApi.uploadCoverImage(file, props.category, props.title || file.name)
    emit('update:modelValue', res.url)
    adminStore.toast('تصویر کاور با موفقیت آپلود شد.', 'success')
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در آپلود تصویر کاور', 'error')
  } finally {
    uploading.value = false
    input.value = ''
  }
}

function clearCover() {
  emit('update:modelValue', '')
}
</script>

<template>
  <div class="cover-uploader">
    <div class="cover-head">
      <label class="cover-label">{{ label }}</label>
      <button type="button" class="link-toggle" @click="showUrlInput = !showUrlInput">
        <Link2 :size="13" />
        <span>{{ showUrlInput ? 'بستن لینک دستی' : 'وارد کردن لینک مستقیم' }}</span>
      </button>
    </div>

    <input
      ref="fileInputRef"
      type="file"
      accept="image/jpeg,image/png,image/webp,image/gif"
      class="sr-input"
      @change="onFileSelected"
    />

    <div v-if="previewUrl" class="preview-card">
      <img :src="previewUrl" alt="پیش‌نمایش کاور" class="preview-img" />
      <div class="preview-actions">
        <button type="button" class="btn btn-outline btn-sm" :disabled="uploading" @click="triggerPick">
          <Upload :size="13" /> {{ uploading ? 'در حال آپلود...' : 'تغییر تصویر' }}
        </button>
        <button type="button" class="btn btn-danger btn-sm btn-icon" aria-label="حذف تصویر کاور" @click="clearCover">
          <Trash2 :size="13" />
        </button>
      </div>
    </div>

    <button v-else type="button" class="drop-zone" :disabled="uploading" @click="triggerPick">
      <ImageIcon :size="20" class="drop-ico" />
      <span class="drop-title">{{ uploading ? 'در حال آپلود تصویر...' : 'انتخاب و آپلود تصویر شاخص' }}</span>
      <span class="drop-hint">فرمت‌های JPG، PNG یا WEBP (نسبت پیشنهادی ۱۶:۹)</span>
    </button>

    <input
      v-if="showUrlInput"
      :value="modelValue"
      class="input"
      dir="ltr"
      placeholder="/media/image/... یا https://..."
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
  </div>
</template>

<style scoped>
.cover-uploader {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cover-label {
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.link-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: none;
  background: transparent;
  color: var(--primary);
  font-family: inherit;
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
  padding: 2px 4px;
}

.sr-input {
  display: none;
}

.drop-zone {
  width: 100%;
  min-height: 92px;
  border-radius: 10px;
  border: 1.5px dashed var(--border-strong, var(--border));
  background: var(--bg-surface-2);
  color: var(--text-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 14px;
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.drop-zone:hover:not(:disabled) {
  border-color: var(--primary);
  background: var(--primary-soft);
}

.drop-ico {
  color: var(--primary);
}

.drop-title {
  font-size: 0.84rem;
  font-weight: 700;
}

.drop-hint {
  font-size: 0.74rem;
  color: var(--text-secondary);
}

.preview-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
}

.preview-img {
  width: 120px;
  height: 68px;
  object-fit: cover;
  border-radius: 7px;
  border: 1px solid var(--border);
  flex-shrink: 0;
}

.preview-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
</style>
