<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Archive, Image as ImageIcon, Link2, Trash2, Upload } from 'lucide-vue-next'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import { MEDIA_ARCHIVE_CATEGORIES, setFileArchiveMeta, suggestMediaCategory } from '../utils/uploadHelper'

const props = withDefaults(
  defineProps<{
    modelValue: string
    pendingFile?: File | null
    deferUpload?: boolean
    category?: string
    title?: string
    label?: string
    hint?: string
    accept?: string
  }>(),
  {
    modelValue: '',
    pendingFile: undefined,
    deferUpload: false,
    category: 'covers',
    title: '',
    label: 'تصویر شاخص / کاور',
    hint: 'فرمت‌های JPG، PNG، WEBP یا SVG (بهینه‌سازی خودکار حجم بدون افت کیفیت)',
    accept: 'image/jpeg,image/png,image/webp,image/gif,image/svg+xml',
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'update:pendingFile', file: File | null): void
}>()

const uploading = ref(false)
const showUrlInput = ref(false)
const dragging = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
const localObjectUrl = ref('')

const addToArchive = ref(false)
const archiveCategory = ref(suggestMediaCategory(props.category, 'image'))
const archiveTitle = ref('')

const isDeferred = computed(() => props.deferUpload || props.pendingFile !== undefined)

function syncArchiveMeta() {
  if (!props.pendingFile) return
  setFileArchiveMeta(props.pendingFile, {
    addToArchive: addToArchive.value,
    category: archiveCategory.value,
    title: archiveTitle.value,
  })
}

watch(
  () => props.pendingFile,
  (file) => {
    if (localObjectUrl.value) {
      URL.revokeObjectURL(localObjectUrl.value)
      localObjectUrl.value = ''
    }
    if (file) {
      localObjectUrl.value = URL.createObjectURL(file)
      if (!archiveTitle.value.trim()) {
        archiveTitle.value = (props.title || file.name.replace(/\.[^/.]+$/, '')).trim()
      }
      archiveCategory.value = suggestMediaCategory(props.category, 'image')
      syncArchiveMeta()
    } else {
      addToArchive.value = false
      archiveTitle.value = ''
    }
  },
  { immediate: true },
)

watch([addToArchive, archiveCategory, archiveTitle], syncArchiveMeta)

watch(
  () => props.title,
  (nextTitle) => {
    if (props.pendingFile && !archiveTitle.value.trim() && nextTitle?.trim()) {
      archiveTitle.value = nextTitle.trim()
    }
  },
)

onBeforeUnmount(() => {
  if (localObjectUrl.value) {
    URL.revokeObjectURL(localObjectUrl.value)
  }
})

const previewUrl = computed(() => {
  if (localObjectUrl.value) return localObjectUrl.value
  const url = (props.modelValue || '').trim()
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
  return base ? `${base}${url}` : url
})

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function triggerPick() {
  fileInputRef.value?.click()
}

async function processFile(file: File | undefined) {
  if (!file) return
  if (!file.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp|gif|svg|bmp|avif)$/i.test(file.name)) {
    adminStore.toast('لطفاً یک فایل تصویری معتبر (JPG, PNG, WEBP, SVG) انتخاب کنید.', 'error')
    return
  }

  if (isDeferred.value) {
    emit('update:pendingFile', file)
    return
  }

  uploading.value = true
  try {
    const targetCat = addToArchive.value ? archiveCategory.value : props.category
    const targetTitle = addToArchive.value
      ? (archiveTitle.value.trim() || props.title || file.name.replace(/\.[^/.]+$/, ''))
      : (props.title || file.name)
    const res = await AdminApi.uploadCoverImage(file, targetCat, targetTitle, addToArchive.value)
    emit('update:modelValue', res.url)
    adminStore.toast(
      addToArchive.value ? 'تصویر آپلود و در آرشیو رسانه ذخیره شد.' : 'تصویر با موفقیت آپلود و بهینه‌سازی شد.',
      'success',
    )
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در آپلود تصویر', 'error')
  } finally {
    uploading.value = false
  }
}

async function onFileSelected(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  await processFile(file)
  input.value = ''
}

async function onDrop(ev: DragEvent) {
  dragging.value = false
  const file = ev.dataTransfer?.files?.[0]
  await processFile(file)
}

function clearCover() {
  emit('update:pendingFile', null)
  emit('update:modelValue', '')
}
</script>

<template>
  <div class="cover-uploader">
    <div class="cover-head">
      <label class="cover-label">{{ label }}</label>
      <button type="button" class="link-toggle" @click="showUrlInput = !showUrlInput">
        <Link2 :size="13" />
        <span>{{ showUrlInput ? 'بستن لینک دستی' : 'لینک خارجی (اختیاری)' }}</span>
      </button>
    </div>

    <input
      ref="fileInputRef"
      type="file"
      :accept="accept"
      class="sr-input"
      @change="onFileSelected"
    />

    <div
      v-if="previewUrl"
      class="preview-card"
      :class="{ 'is-dragging': dragging }"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <img :src="previewUrl" alt="پیش‌نمایش تصویر" class="preview-img" />
      <div class="preview-meta">
        <div v-if="pendingFile" class="pending-info">
          <strong class="pending-name">{{ pendingFile.name }}</strong>
          <span class="badge badge-accent">{{ formatBytes(pendingFile.size) }} · آماده ارسال همراه فرم</span>
        </div>
        <div class="preview-actions">
          <button type="button" class="btn btn-outline btn-sm" :disabled="uploading" @click="triggerPick">
            <Upload :size="13" /> {{ uploading ? 'در حال آپلود...' : 'تغییر فایل' }}
          </button>
          <button type="button" class="btn btn-danger btn-sm btn-icon" aria-label="حذف تصویر" @click="clearCover">
            <Trash2 :size="13" />
          </button>
        </div>
      </div>
    </div>

    <button
      v-else
      type="button"
      class="drop-zone"
      :class="{ 'is-dragging': dragging }"
      :disabled="uploading"
      @click="triggerPick"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <ImageIcon :size="20" class="drop-ico" />
      <span class="drop-title">{{ uploading ? 'در حال آپلود تصویر...' : 'انتخاب فایل تصویر از سیستم (یا کشیدن و رها کردن)' }}</span>
      <span class="drop-hint">{{ hint }}</span>
    </button>

    <div v-if="pendingFile || !isDeferred" class="archive-box">
      <label class="archive-check">
        <input v-model="addToArchive" type="checkbox" />
        <Archive :size="14" />
        <span>افزودن این فایل به آرشیو رسانه عمومی سایت</span>
      </label>

      <div v-if="addToArchive" class="archive-fields">
        <div class="archive-field">
          <label>نام در آرشیو رسانه *</label>
          <input
            v-model="archiveTitle"
            class="input"
            placeholder="نام نمایشی فایل در آرشیو..."
          />
        </div>
        <div class="archive-field">
          <label>دسته‌بندی آرشیو رسانه *</label>
          <select v-model="archiveCategory" class="select">
            <option v-for="cat in MEDIA_ARCHIVE_CATEGORIES" :key="cat.key" :value="cat.key">{{ cat.label }}</option>
          </select>
        </div>
      </div>
    </div>

    <input
      v-if="showUrlInput"
      :value="modelValue"
      class="input"
      dir="ltr"
      placeholder="https://... یا /media/image/..."
      @input="emit('update:pendingFile', null); emit('update:modelValue', ($event.target as HTMLInputElement).value)"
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

.drop-zone:hover:not(:disabled),
.drop-zone.is-dragging,
.preview-card.is-dragging {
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
  width: 112px;
  height: 68px;
  object-fit: cover;
  border-radius: 7px;
  border: 1px solid var(--border);
  flex-shrink: 0;
}

.preview-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.pending-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pending-name {
  font-size: 0.8rem;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.archive-box {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border-subtle, var(--border));
  background: var(--bg-surface-2);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.archive-check {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-primary);
  cursor: pointer;
}

.archive-fields {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 10px;
}

.archive-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-secondary);
}

@media (max-width: 640px) {
  .archive-fields {
    grid-template-columns: 1fr;
  }
}

.preview-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
</style>
