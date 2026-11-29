<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  File as FileIcon,
  FileText,
  Film,
  Image as ImageIcon,
  Music,
  Paperclip,
  Plus,
  Trash2,
} from 'lucide-vue-next'
import type { PostAttachment } from '../types'
import { formatFileSize, MEDIA_ARCHIVE_CATEGORIES, suggestMediaCategory } from '../utils/uploadHelper'

export interface DraftAttachmentItem {
  key: string
  file: File | null
  previewUrl: string
  addToArchive?: boolean
  archiveCategory?: string
  attachment: PostAttachment
}

const props = defineProps<{
  modelValue: DraftAttachmentItem[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', items: DraftAttachmentItem[]): void
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const dragging = ref(false)
const createdUrls: string[] = []

onBeforeUnmount(() => {
  createdUrls.forEach((u) => URL.revokeObjectURL(u))
})

function inferFileType(file: File): PostAttachment['file_type'] {
  const ct = (file.type || '').toLowerCase()
  const name = file.name.toLowerCase()
  if (ct.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|svg|bmp|avif)$/.test(name)) return 'image'
  if (ct.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac|opus|amr|wma)$/.test(name)) return 'audio'
  if (ct.startsWith('video/') || /\.(mp4|webm|mkv|mov|avi|3gp)$/.test(name)) return 'video'
  if (/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|rtf|odt|ods|odp)$/.test(name)) return 'document'
  return 'file'
}

function resolvePreview(url: string): string {
  if (!url) return ''
  if (url.startsWith('blob:') || url.startsWith('http://') || url.startsWith('https://')) return url
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
  return base ? `${base}${url}` : url
}

function addFiles(fileList: FileList | null) {
  if (!fileList || fileList.length === 0) return
  const next = [...props.modelValue]
  Array.from(fileList).forEach((file) => {
    const ftype = inferFileType(file)
    let previewUrl = ''
    if (ftype === 'image' || ftype === 'audio' || ftype === 'video') {
      previewUrl = URL.createObjectURL(file)
      createdUrls.push(previewUrl)
    }
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '')
    next.push({
      key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl,
      addToArchive: false,
      archiveCategory: suggestMediaCategory('', ftype),
      attachment: {
        id: '',
        url: '',
        title: cleanTitle,
        original_filename: file.name,
        file_type: ftype,
        mime_type: file.type || 'application/octet-stream',
        size_bytes: file.size,
        caption: '',
      },
    })
  })
  emit('update:modelValue', next)
}

function onInputChange(ev: Event) {
  const input = ev.target as HTMLInputElement
  addFiles(input.files)
  input.value = ''
}

function onDrop(ev: DragEvent) {
  dragging.value = false
  addFiles(ev.dataTransfer?.files || null)
}

function removeAt(idx: number) {
  const next = [...props.modelValue]
  next.splice(idx, 1)
  emit('update:modelValue', next)
}

function moveItem(idx: number, delta: -1 | 1) {
  const target = idx + delta
  if (target < 0 || target >= props.modelValue.length) return
  const next = [...props.modelValue]
  const [item] = next.splice(idx, 1)
  next.splice(target, 0, item)
  emit('update:modelValue', next)
}

function fileTypeLabel(t: PostAttachment['file_type']): string {
  if (t === 'image') return 'تصویر'
  if (t === 'audio') return 'صوت / ویس'
  if (t === 'video') return 'ویدئو'
  if (t === 'document') return 'سند / جزوه'
  return 'فایل پیوست'
}
</script>

<template>
  <div class="channel-picker">
    <div class="picker-head">
      <div>
        <label class="picker-label">پیوست‌های چندرسانه‌ای پست (مشابه کانال تلگرام / ایتا)</label>
        <div class="muted text-sm">می‌توانید هم‌زمان چند تصویر، ویس/صوت، ویدئو، PDF، جزوه، فایل فشرده یا هر نوع فایل دیگری را انتخاب و همراه پست ارسال کنید.</div>
      </div>
      <button type="button" class="btn btn-outline btn-sm" @click="fileInputRef?.click()">
        <Plus :size="14" /> افزودن فایل(ها)
      </button>
    </div>

    <input
      ref="fileInputRef"
      type="file"
      multiple
      class="sr-input"
      @change="onInputChange"
    />

    <button
      type="button"
      class="drop-area"
      :class="{ 'is-dragging': dragging }"
      @click="fileInputRef?.click()"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <Paperclip :size="20" class="drop-ico" />
      <span class="drop-title">برای انتخاب چند فایل کلیک کنید یا فایل‌ها را اینجا رها کنید</span>
      <span class="drop-hint">تصویر، صوت/ویس، ویدئو، PDF، Word، Excel، ZIP و سایر فرمت‌ها (حداکثر ۵۰ مگابایت برای هر فایل)</span>
    </button>

    <div v-if="modelValue.length > 0" class="att-list">
      <div v-for="(item, idx) in modelValue" :key="item.key" class="att-card">
        <div class="att-thumb">
          <img
            v-if="item.attachment.file_type === 'image' && (item.previewUrl || item.attachment.url)"
            :src="item.previewUrl || resolvePreview(item.attachment.url)"
            :alt="item.attachment.title"
            class="att-img"
          />
          <video
            v-else-if="item.attachment.file_type === 'video' && (item.previewUrl || item.attachment.url)"
            :src="item.previewUrl || resolvePreview(item.attachment.url)"
            controls
            class="att-video"
          />
          <div v-else class="att-icon-box">
            <ImageIcon v-if="item.attachment.file_type === 'image'" :size="22" />
            <Music v-else-if="item.attachment.file_type === 'audio'" :size="22" />
            <Film v-else-if="item.attachment.file_type === 'video'" :size="22" />
            <FileText v-else-if="item.attachment.file_type === 'document'" :size="22" />
            <FileIcon v-else :size="22" />
            <span>{{ fileTypeLabel(item.attachment.file_type) }}</span>
          </div>
        </div>

        <div class="att-fields">
          <div class="att-top-row">
            <span class="badge badge-neutral">{{ fileTypeLabel(item.attachment.file_type) }}</span>
            <span class="muted text-sm tabular">{{ formatFileSize(item.attachment.size_bytes) }}</span>
            <span v-if="item.file" class="badge badge-accent">آماده ارسال با فرم</span>
            <span v-else class="badge badge-green">ذخیره‌شده</span>
            <span class="muted text-sm filename-trim" dir="ltr">{{ item.attachment.original_filename }}</span>
          </div>

          <audio
            v-if="item.attachment.file_type === 'audio' && (item.previewUrl || item.attachment.url)"
            :src="item.previewUrl || resolvePreview(item.attachment.url)"
            controls
            style="width: 100%; height: 34px"
          />

          <div class="att-inputs">
            <input
              v-model="item.attachment.title"
              class="input"
              placeholder="عنوان نمایشی فایل..."
            />
            <input
              v-model="item.attachment.caption"
              class="input"
              placeholder="توضیح / کپشن زیر فایل (اختیاری)..."
            />
          </div>

          <div v-if="item.file" class="att-archive-box">
            <label class="att-archive-check">
              <input v-model="item.addToArchive" type="checkbox" />
              <Archive :size="13" />
              <span>افزودن این فایل به آرشیو رسانه عمومی سایت</span>
            </label>
            <div v-if="item.addToArchive" class="att-archive-fields">
              <div class="att-archive-field">
                <label>نام فایل در آرشیو *</label>
                <input
                  v-model="item.attachment.title"
                  class="input"
                  placeholder="نام نمایشی در آرشیو رسانه..."
                />
              </div>
              <div class="att-archive-field">
                <label>دسته‌بندی در آرشیو *</label>
                <select v-model="item.archiveCategory" class="select">
                  <option v-for="cat in MEDIA_ARCHIVE_CATEGORIES" :key="cat.key" :value="cat.key">{{ cat.label }}</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div class="att-actions">
          <button
            type="button"
            class="btn btn-outline btn-sm btn-icon"
            :disabled="idx === 0"
            title="انتقال به بالا"
            @click="moveItem(idx, -1)"
          >
            <ArrowUp :size="13" />
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm btn-icon"
            :disabled="idx === modelValue.length - 1"
            title="انتقال به پایین"
            @click="moveItem(idx, 1)"
          >
            <ArrowDown :size="13" />
          </button>
          <button
            type="button"
            class="btn btn-danger btn-sm btn-icon"
            title="حذف فایل"
            @click="removeAt(idx)"
          >
            <Trash2 :size="13" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.channel-picker {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
}

.picker-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}

.picker-label {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--text-primary);
  display: block;
  margin-bottom: 2px;
}

.sr-input {
  display: none;
}

.drop-area {
  width: 100%;
  min-height: 82px;
  border-radius: 10px;
  border: 1.5px dashed var(--border-strong, var(--border));
  background: var(--bg-surface);
  color: var(--text-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 12px;
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.drop-area:hover,
.drop-area.is-dragging {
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

.att-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.att-card {
  display: grid;
  grid-template-columns: 110px 1fr auto;
  gap: 12px;
  align-items: center;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
}

.att-thumb {
  width: 110px;
  height: 78px;
  border-radius: 8px;
  overflow: hidden;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
}

.att-img,
.att-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.att-icon-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--primary);
  text-align: center;
  padding: 4px;
}

.att-fields {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.att-top-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.filename-trim {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.att-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.att-actions {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.att-archive-box {
  padding: 8px 10px;
  border-radius: 9px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-subtle, var(--border));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.att-archive-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-primary);
  cursor: pointer;
}

.att-archive-fields {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 8px;
}

.att-archive-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--text-secondary);
}

@media (max-width: 760px) {
  .att-card {
    grid-template-columns: 1fr;
  }
  .att-thumb {
    width: 100%;
    height: 130px;
  }
  .att-inputs,
  .att-archive-fields {
    grid-template-columns: 1fr;
  }
  .att-actions {
    flex-direction: row;
  }
}
</style>
