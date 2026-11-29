<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Copy, Trash2, Upload } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { MediaItem } from '../types'

const mediaList = ref<MediaItem[]>([])
const fileInput = ref<HTMLInputElement | null>(null)
const title = ref('')
const category = ref('gallery')
const isPublic = ref(true)
const uploading = ref(false)

async function loadMedia() {
  mediaList.value = (await AdminApi.getMedia()).items
}

async function handleUpload() {
  const file = fileInput.value?.files?.[0]
  if (!file) {
    adminStore.toast('لطفاً یک فایل انتخاب کنید.', 'error')
    return
  }
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('title', title.value)
    fd.append('category', category.value)
    fd.append('is_public_gallery', String(isPublic.value))
    await AdminApi.uploadMedia(fd)
    title.value = ''
    if (fileInput.value) fileInput.value.value = ''
    adminStore.toast('فایل با موفقیت روی سرور آپلود شد.', 'success')
    await loadMedia()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در آپلود', 'error')
  } finally {
    uploading.value = false
  }
}

function copyUrl(url: string) {
  navigator.clipboard.writeText(url)
  adminStore.toast('مسیر فایل کپی شد.', 'info')
}

async function removeMedia(id: string) {
  await AdminApi.deleteMedia(id)
  adminStore.toast('فایل از سرور حذف شد.', 'info')
  await loadMedia()
}

onMounted(loadMedia)
</script>

<template>
  <AdminLayout>
    <h1 style="margin-top: 0">کتابخانه رسانه (ذخیره‌شده روی سرور اصلی)</h1>

    <div class="card" style="margin-bottom: 20px">
      <h3 style="margin-top: 0">آپلود فایل جدید (تصویر، صوت، ویدئو یا PDF)</h3>
      <form class="upload-grid" @submit.prevent="handleUpload">
        <input ref="fileInput" type="file" class="input" required />
        <input v-model="title" class="input" placeholder="عنوان فایل (اختیاری)" />
        <select v-model="category" class="select">
          <option value="gallery">گالری</option>
          <option value="speech">سخنرانی</option>
          <option value="banner">بنر / کاور</option>
          <option value="document">سند / جزوه</option>
        </select>
        <label style="display: flex; align-items: center; gap: 6px">
          <input v-model="isPublic" type="checkbox" /> نمایش در گالری عمومی
        </label>
        <button type="submit" class="btn btn-accent" :disabled="uploading">
          <Upload :size="16" /> {{ uploading ? 'در حال آپلود...' : 'آپلود روی سرور' }}
        </button>
      </form>
    </div>

    <div class="media-grid">
      <div v-for="m in mediaList" :key="m.id" class="card media-item">
        <img v-if="m.media_type === 'image'" :src="m.url" :alt="m.title" class="preview-img" />
        <div v-else class="preview-box">{{ m.media_type.toUpperCase() }}</div>
        <strong>{{ m.title }}</strong>
        <div class="muted" dir="ltr">{{ m.url }}</div>
        <div style="display: flex; gap: 8px; margin-top: auto">
          <button class="btn btn-outline btn-sm" @click="copyUrl(m.url)"><Copy :size="14" /> کپی لینک</button>
          <button class="btn btn-danger btn-sm" @click="removeMedia(m.id)"><Trash2 :size="14" /></button>
        </div>
      </div>
    </div>
  </AdminLayout>
</template>

<style scoped>
.upload-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; align-items: center; }
.media-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
.media-item { display: flex; flex-direction: column; gap: 8px; }
.preview-img { width: 100%; height: 150px; object-fit: cover; border-radius: 10px; }
.preview-box { height: 150px; border-radius: 10px; background: var(--bg-input); display: grid; place-items: center; font-weight: 800; color: var(--accent); }
</style>
