<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Archive, Copy, Edit3, FileText, Film, Image as ImageIcon, Music, Search, Trash2, Upload, X } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import HashtagInput from '../components/HashtagInput.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { MediaItem } from '../types'

const mediaList = ref<MediaItem[]>([])
const loading = ref(true)
const fileInput = ref<HTMLInputElement | null>(null)
const title = ref('')
const category = ref('gallery')
const isPublic = ref(true)
const uploadTags = ref<string[]>([])
const uploading = ref(false)
const searchQuery = ref('')
const typeFilter = ref('')
const categoryFilter = ref('')
const archiveFilter = ref('')
const editingMedia = ref<MediaItem | null>(null)
const savingEdit = ref(false)
const editForm = reactive({
  title: '',
  category: 'gallery',
  description: '',
  is_public_gallery: true,
  tags: [] as string[],
})

const mediaCategoryLabels: Record<string, string> = {
  gallery: 'گالری تصاویر',
  speech: 'سخنرانی و صوت',
  quran: 'تلاوت و قرآنی',
  maddahi: 'مداحی و روضه',
  banner: 'بنر و پوستر',
  document: 'سند و جزوه',
  youth: 'نوجوانان',
  basij: 'بسیج',
  video_report: 'گزارش ویدئویی',
  general: 'عمومی',
}

function catLabel(c: string) {
  return mediaCategoryLabels[c] || c || 'عمومی'
}

const filteredMedia = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return mediaList.value.filter((m) => {
    if (typeFilter.value && m.media_type !== typeFilter.value) return false
    if (categoryFilter.value && m.category !== categoryFilter.value) return false
    if (archiveFilter.value === 'public' && !m.is_public_gallery) return false
    if (archiveFilter.value === 'internal' && m.is_public_gallery) return false
    if (!q) return true
    return (
      (m.title || '').toLowerCase().includes(q) ||
      m.url.toLowerCase().includes(q) ||
      (m.tags || []).some((t) => t.toLowerCase().includes(q))
    )
  })
})

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

function typeLabel(t: string) {
  if (t === 'image') return 'تصویر'
  if (t === 'audio') return 'صوت'
  if (t === 'video') return 'ویدئو'
  return 'سند'
}

async function loadMedia() {
  loading.value = true
  try {
    mediaList.value = (await AdminApi.getMedia()).items
  } finally {
    loading.value = false
  }
}

async function handleUpload() {
  const files = fileInput.value?.files
  if (!files || files.length === 0) {
    adminStore.toast('لطفاً حداقل یک فایل انتخاب کنید.', 'error')
    return
  }
  uploading.value = true
  try {
    let savedBytes = 0
    for (const file of Array.from(files)) {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('title', files.length === 1 ? title.value : '')
      fd.append('category', category.value)
      fd.append('is_public_gallery', String(isPublic.value))
      if (uploadTags.value.length) {
        fd.append('tags', JSON.stringify(uploadTags.value))
      }
      const uploaded = await AdminApi.uploadMedia(fd)
      if (uploaded.compressed && uploaded.original_size_bytes && uploaded.original_size_bytes > uploaded.size_bytes) {
        savedBytes += uploaded.original_size_bytes - uploaded.size_bytes
      }
    }
    title.value = ''
    uploadTags.value = []
    if (fileInput.value) fileInput.value.value = ''
    const savedMsg = savedBytes > 1024 ? ` (صرفه‌جویی ${Math.round(savedBytes / 1024)} KB با فشرده‌سازی)` : ''
    adminStore.toast(`${files.length} فایل با موفقیت روی سرور آپلود شد${savedMsg}.`, 'success')
    await loadMedia()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در آپلود', 'error')
  } finally {
    uploading.value = false
  }
}

function copyUrl(url: string) {
  navigator.clipboard.writeText(url)
  adminStore.toast('مسیر فایل در کلیپ‌بورد کپی شد.', 'info')
}

async function toggleArchiveVisibility(m: MediaItem) {
  await AdminApi.updateMedia(m.id, { is_public_gallery: !m.is_public_gallery })
  adminStore.toast(
    !m.is_public_gallery ? 'فایل به آرشیو رسانه عمومی اضافه شد.' : 'فایل از آرشیو عمومی برداشته شد.',
    'success',
  )
  await loadMedia()
}

async function removeMedia(id: string) {
  await AdminApi.deleteMedia(id)
  adminStore.toast('فایل از سرور حذف شد.', 'info')
  await loadMedia()
}

function startEditMedia(m: MediaItem) {
  editingMedia.value = m
  editForm.title = m.title || ''
  editForm.category = m.category || 'gallery'
  editForm.description = m.description || ''
  editForm.is_public_gallery = Boolean(m.is_public_gallery)
  editForm.tags = [...(m.tags || [])]
}

async function saveMediaEdit() {
  if (!editingMedia.value) return
  savingEdit.value = true
  try {
    await AdminApi.updateMedia(editingMedia.value.id, {
      title: editForm.title.trim(),
      category: editForm.category,
      description: editForm.description.trim(),
      is_public_gallery: editForm.is_public_gallery,
      tags: editForm.tags,
    })
    adminStore.toast('اطلاعات و هشتگ‌های رسانه ذخیره شد.', 'success')
    editingMedia.value = null
    await loadMedia()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ویرایش رسانه', 'error')
  } finally {
    savingEdit.value = false
  }
}

onMounted(loadMedia)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">رسانه</h1>
        <p class="page-subtitle">آپلود و مدیریت مستقیم تصاویر، صوت سخنرانی‌ها، ویدئو و اسناد روی سرور اصلی</p>
      </div>
      <span class="muted tabular">{{ fmt(mediaList.length) }} فایل ذخیره شده</span>
    </div>

    <div class="card" style="margin-bottom: 20px">
      <div class="card-header">
        <h2 class="card-title"><Upload :size="17" /> بارگذاری فایل جدید</h2>
      </div>
      <form class="upload-grid" @submit.prevent="handleUpload">
        <div class="field">
          <label>انتخاب فایل(ها) *</label>
          <input ref="fileInput" type="file" multiple class="input" required />
        </div>
        <div class="field">
          <label>عنوان فایل</label>
          <input v-model="title" class="input" placeholder="عنوان نمایشی (اختیاری)" />
        </div>
        <div class="field">
          <label>دسته‌بندی</label>
          <select v-model="category" class="select">
            <option v-for="(label, key) in mediaCategoryLabels" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
        <div class="upload-submit">
          <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.84rem">
            <input v-model="isPublic" type="checkbox" /> نمایش در گالری عمومی
          </label>
          <button type="submit" class="btn btn-primary" :disabled="uploading">
            <Upload :size="15" />
            <span>{{ uploading ? 'در حال آپلود...' : 'آپلود روی سرور' }}</span>
          </button>
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <HashtagInput v-model="uploadTags" />
        </div>
      </form>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="searchQuery" class="input" placeholder="جستجو در نام یا آدرس فایل..." />
        </div>
        <div class="toolbar-group">
          <select v-model="categoryFilter" class="select" style="width: auto; min-width: 145px">
            <option value="">همه دسته‌ها</option>
            <option v-for="(label, key) in mediaCategoryLabels" :key="key" :value="key">{{ label }}</option>
          </select>
          <select v-model="archiveFilter" class="select" style="width: auto; min-width: 150px">
            <option value="">همه فایل‌ها</option>
            <option value="public">موجود در آرشیو عمومی</option>
            <option value="internal">فقط پیوست فرم‌ها</option>
          </select>
          <select v-model="typeFilter" class="select" style="width: auto; min-width: 145px">
            <option value="">همه فرمت‌ها</option>
            <option value="image">تصاویر</option>
            <option value="audio">صوت‌ها</option>
            <option value="video">ویدئوها</option>
            <option value="document">اسناد PDF</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="media-grid">
        <div v-for="i in 4" :key="i" class="skeleton" style="height: 230px" />
      </div>

      <div v-else-if="filteredMedia.length === 0" class="empty-box">
        <ImageIcon :size="28" class="muted" />
        <div class="empty-box-title">فایلی در کتابخانه یافت نشد</div>
      </div>

      <div v-else class="media-grid">
        <div v-for="m in filteredMedia" :key="m.id" class="media-item">
          <div class="media-thumb">
            <img v-if="m.media_type === 'image'" :src="m.url" :alt="m.title" class="preview-img" />
            <div v-else class="preview-box">
              <Music v-if="m.media_type === 'audio'" :size="26" />
              <Film v-else-if="m.media_type === 'video'" :size="26" />
              <FileText v-else :size="26" />
              <span>{{ typeLabel(m.media_type) }}</span>
            </div>
          </div>
          <div class="media-body">
            <div class="media-title">{{ m.title || 'بدون عنوان' }}</div>
            <div style="display: flex; gap: 6px; flex-wrap: wrap">
              <span class="badge badge-neutral">{{ typeLabel(m.media_type) }}</span>
              <span class="badge badge-accent">{{ catLabel(m.category) }}</span>
              <span class="badge" :class="m.is_public_gallery ? 'badge-green' : 'badge-neutral'">
                {{ m.is_public_gallery ? 'آرشیو عمومی' : 'فقط فرم' }}
              </span>
            </div>
            <div v-if="m.tags?.length" class="table-tags">
              <span v-for="t in m.tags" :key="t" class="table-tag">#{{ t }}</span>
            </div>
            <div class="muted text-sm media-url" dir="ltr">{{ m.url }}</div>
            <div class="media-actions">
              <button type="button" class="btn btn-outline btn-sm" style="flex: 1" @click="copyUrl(m.url)">
                <Copy :size="13" /> کپی لینک
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm btn-icon"
                title="ویرایش عنوان و هشتگ‌ها"
                :aria-label="`ویرایش ${m.title}`"
                @click="startEditMedia(m)"
              >
                <Edit3 :size="14" />
              </button>
              <button
                type="button"
                class="btn btn-sm btn-icon"
                :class="m.is_public_gallery ? 'btn-accent' : 'btn-outline'"
                :title="m.is_public_gallery ? 'برداشتن از آرشیو عمومی' : 'افزودن به آرشیو عمومی'"
                @click="toggleArchiveVisibility(m)"
              >
                <Archive :size="14" />
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm btn-icon"
                :aria-label="`حذف ${m.title}`"
                @click="removeMedia(m.id)"
              >
                <Trash2 :size="14" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Media Metadata & Hashtags Modal -->
    <div v-if="editingMedia" class="modal-backdrop" @click.self="editingMedia = null">
      <div class="card modal-card">
        <div class="card-header">
          <h3 class="card-title"><Edit3 :size="16" /> ویرایش مشخصات و هشتگ‌های رسانه</h3>
          <button type="button" class="btn btn-ghost btn-sm btn-icon" aria-label="بستن" @click="editingMedia = null">
            <X :size="16" />
          </button>
        </div>
        <form class="form-grid" @submit.prevent="saveMediaEdit">
          <div class="field">
            <label>عنوان رسانه</label>
            <input v-model="editForm.title" class="input" required />
          </div>
          <div class="field">
            <label>دسته‌بندی</label>
            <select v-model="editForm.category" class="select">
              <option v-for="(label, key) in mediaCategoryLabels" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
          <div class="field" style="grid-column: 1 / -1">
            <label>توضیحات</label>
            <input v-model="editForm.description" class="input" placeholder="توضیح کوتاه رسانه..." />
          </div>
          <div class="field" style="grid-column: 1 / -1">
            <HashtagInput v-model="editForm.tags" />
          </div>
          <div style="grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap">
            <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 0.85rem">
              <input v-model="editForm.is_public_gallery" type="checkbox" /> نمایش در گالری عمومی
            </label>
            <div style="display: flex; gap: 8px">
              <button type="button" class="btn btn-outline btn-sm" @click="editingMedia = null">انصراف</button>
              <button type="submit" class="btn btn-primary btn-sm" :disabled="savingEdit">
                {{ savingEdit ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  </AdminLayout>
</template>

<style scoped>
.upload-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  gap: 14px;
  align-items: end;
}

.upload-submit {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 16px;
}

.media-item {
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  overflow: hidden;
  background: var(--bg-surface-2);
  display: flex;
  flex-direction: column;
}

.media-thumb {
  height: 150px;
  background: var(--bg-input);
  overflow: hidden;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.preview-box {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-weight: 700;
  color: var(--primary);
}

.media-body {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}

.media-title {
  font-weight: 700;
  font-size: 0.88rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.media-url {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: ui-monospace, monospace;
  font-size: 0.74rem;
}

.media-actions {
  display: flex;
  gap: 6px;
  margin-top: auto;
  padding-top: 8px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(9, 13, 18, 0.72);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
}

.modal-card {
  width: min(560px, 100%);
  max-height: 90vh;
  overflow-y: auto;
}
</style>
