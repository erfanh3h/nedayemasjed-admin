<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Edit3, Eye, Newspaper, Paperclip, Pin, Plus, Search, Trash2, X } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import ChannelAttachmentsPicker, { type DraftAttachmentItem } from '../components/ChannelAttachmentsPicker.vue'
import CoverImageUploader from '../components/CoverImageUploader.vue'
import HashtagInput from '../components/HashtagInput.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { CategoryItem, PostAttachment, PostItem } from '../types'
import { formatFileSize, resolveCoverUpload } from '../utils/uploadHelper'

const posts = ref<PostItem[]>([])
const loading = ref(true)
const saving = ref(false)
const showForm = ref(false)
const editingId = ref<string | null>(null)
const searchQuery = ref('')
const categoryFilter = ref('')
const statusFilter = ref('')
const fromDate = ref('')
const toDate = ref('')

const coverFile = ref<File | null>(null)
const draftAttachments = ref<DraftAttachmentItem[]>([])

const form = reactive({
  title: '',
  summary: '',
  content: '',
  category: 'news' as PostItem['category'],
  cover_image_url: '',
  eitaa_message_url: '',
  tags: [] as string[],
  is_pinned: false,
  is_published: true,
  show_in_header: false,
})

const newsCategories = ref<CategoryItem[]>([])
const showCategoryModal = ref(false)
const categoryLabels = computed<Record<string, string>>(() => {
  const base: Record<string, string> = {
    news: 'اخبار',
    announcement: 'اطلاعیه',
    cultural: 'فرهنگی',
    speech: 'سخنرانی',
    eitaa: 'بازنشر ایتا',
    quran: 'قرآنی و معارف',
    youth: 'نوجوانان',
    basij: 'بسیج',
    charity: 'خیریه و مواسات',
    report: 'گزارش تصویری',
  }
  for (const c of newsCategories.value) {
    base[c.key] = c.label
  }
  return base
})

async function loadNewsCategories() {
  try {
    const res = await AdminApi.getCategories('news')
    newsCategories.value = res.items || []
  } catch {
    // keep built-in fallback
  }
}

async function onNewsCategoryChanged(created?: CategoryItem) {
  await loadNewsCategories()
  if (created) form.category = created.key
}

function catLabel(cat: string) {
  return categoryLabels.value[cat] || cat
}

function fmt(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n || 0)
}

const filteredPosts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return posts.value.filter((p) => {
    if (categoryFilter.value && p.category !== categoryFilter.value) return false
    if (statusFilter.value === 'published' && !p.is_published) return false
    if (statusFilter.value === 'draft' && p.is_published) return false
    if (!q) return true
    return (
      p.title.toLowerCase().includes(q) ||
      (p.summary || '').toLowerCase().includes(q) ||
      (p.tags || []).some((t) => t.toLowerCase().includes(q))
    )
  })
})

function reset() {
  editingId.value = null
  coverFile.value = null
  draftAttachments.value = []
  form.title = ''
  form.summary = ''
  form.content = ''
  form.category = 'news'
  form.cover_image_url = ''
  form.eitaa_message_url = ''
  form.tags = []
  form.is_pinned = false
  form.is_published = true
  form.show_in_header = false
}

function startEdit(p: PostItem) {
  editingId.value = p.id
  coverFile.value = null
  form.title = p.title
  form.summary = p.summary
  form.content = p.content
  form.category = p.category
  form.cover_image_url = p.cover_image_url
  form.eitaa_message_url = p.eitaa_message_url
  form.tags = [...(p.tags || [])]
  form.is_pinned = p.is_pinned
  form.is_published = p.is_published
  form.show_in_header = Boolean(p.show_in_header)
  draftAttachments.value = (p.attachments || []).map((att, idx) => ({
    key: att.id || `existing-${idx}-${att.url}`,
    file: null,
    previewUrl: '',
    attachment: { ...att },
  }))
  showForm.value = true
}

async function loadPosts() {
  loading.value = true
  try {
    posts.value = (
      await AdminApi.getPosts({
        from_date: fromDate.value || undefined,
        to_date: toDate.value || undefined,
      })
    ).items
  } finally {
    loading.value = false
  }
}

async function savePost() {
  saving.value = true
  try {
    const coverUrl = await resolveCoverUpload(form.cover_image_url, coverFile.value, 'news', form.title)

    const uploadedAttachments: PostAttachment[] = []
    for (const item of draftAttachments.value) {
      if (item.file) {
        const addToArchive = Boolean(item.addToArchive)
        const targetCat = addToArchive ? (item.archiveCategory || 'gallery') : 'news'
        const targetTitle = (item.attachment.title || '').trim() || item.file.name.replace(/\.[^/.]+$/, '')
        const res = await AdminApi.uploadFile(item.file, targetCat, targetTitle, addToArchive)
        const mappedType: PostAttachment['file_type'] =
          res.media_type === 'image' || res.media_type === 'audio' || res.media_type === 'video' || res.media_type === 'document'
            ? res.media_type
            : 'file'
        uploadedAttachments.push({
          id: res.id,
          url: res.url,
          title: (item.attachment.title || res.title || item.file.name).trim(),
          original_filename: res.original_filename || item.file.name,
          file_type: mappedType,
          mime_type: res.mime_type || item.attachment.mime_type || 'application/octet-stream',
          size_bytes: res.size_bytes,
          caption: (item.attachment.caption || '').trim(),
        })
      } else if (item.attachment.url) {
        uploadedAttachments.push({
          ...item.attachment,
          title: (item.attachment.title || item.attachment.original_filename || 'فایل پیوست').trim(),
          caption: (item.attachment.caption || '').trim(),
        })
      }
    }

    const payload = {
      title: form.title,
      summary: form.summary,
      content: form.content,
      category: form.category,
      cover_image_url: coverUrl,
      attachments: uploadedAttachments,
      tags: form.tags,
      eitaa_message_url: form.eitaa_message_url,
      is_pinned: form.is_pinned,
      is_published: form.is_published,
      show_in_header: form.show_in_header,
    }
    if (editingId.value) {
      await AdminApi.updatePost(editingId.value, payload)
      adminStore.toast('مطلب و پیوست‌ها با موفقیت ویرایش شد.', 'success')
    } else {
      await AdminApi.createPost(payload)
      adminStore.toast('پست خبری جدید منتشر شد.', 'success')
    }
    showForm.value = false
    reset()
    await loadPosts()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ذخیره مطلب', 'error')
  } finally {
    saving.value = false
  }
}

async function removePost(id: string) {
  await AdminApi.deletePost(id)
  adminStore.toast('مطلب حذف شد.', 'info')
  await loadPosts()
}

onMounted(() => { loadPosts(); loadNewsCategories() })
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">اخبار، اطلاعیه‌ها و بازنشر کانال</h1>
        <p class="page-subtitle">انتشار پست‌های چندرسانه‌ای مشابه کانال ایتا و تلگرام همراه با چند فایل از هر نوع</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-outline" @click="showCategoryModal = true">
          <FolderPlus :size="15" />
          <span>دسته‌بندی جدید</span>
        </button>
        <button
          type="button"
          class="btn"
          :class="showForm ? 'btn-outline' : 'btn-accent'"
          @click="reset(); showForm = !showForm"
        >
          <X v-if="showForm" :size="16" />
          <Plus v-else :size="16" />
          <span>{{ showForm ? 'بستن فرم' : 'پست / خبر جدید' }}</span>
        </button>
      </div>
    </div>

    <div v-if="showForm" class="card form-panel">
      <div class="card-header">
        <h2 class="card-title">{{ editingId ? 'ویرایش پست خبری' : 'انتشار پست جدید کانال' }}</h2>
        <button type="button" class="btn btn-ghost btn-sm" @click="showForm = false; reset()">انصراف</button>
      </div>

      <form class="form-grid" @submit.prevent="savePost">
        <div class="field">
          <label>عنوان مطلب *</label>
          <input v-model="form.title" class="input" placeholder="عنوان خبر یا اطلاعیه..." required />
        </div>
        <div class="field">
          <label>دسته‌بندی</label>
          <div style="display: flex; gap: 8px; align-items: center">
            <select v-model="form.category" class="select" style="flex: 1">
              <option v-for="(label, key) in categoryLabels" :key="key" :value="key">{{ label }}</option>
            </select>
            <button type="button" class="btn btn-outline btn-sm" title="ایجاد دسته‌بندی جدید" @click="showCategoryModal = true">
              <Plus :size="14" /> جدید
            </button>
          </div>
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <CoverImageUploader
            v-model="form.cover_image_url"
            v-model:pending-file="coverFile"
            defer-upload
            category="news"
            :title="form.title"
            label="تصویر شاخص پست (انتخاب فایل مستقیم داخل فرم)"
          />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <ChannelAttachmentsPicker v-model="draftAttachments" />
        </div>
        <div class="field">
          <label>لینک پیام ایتا (اختیاری)</label>
          <input v-model="form.eitaa_message_url" class="input" dir="ltr" placeholder="https://eitaa.com/..." />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <HashtagInput v-model="form.tags" />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <label>خلاصه خبر</label>
          <input v-model="form.summary" class="input" placeholder="توضیح کوتاه برای کارت‌های پیش‌نمایش" />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <label>متن کامل *</label>
          <textarea v-model="form.content" class="textarea" rows="5" placeholder="متن کامل خبر یا پست کانال..." required />
        </div>
        <div class="check-row" style="grid-column: 1 / -1">
          <label class="check-item"><input v-model="form.is_published" type="checkbox" /> <span>منتشرشده</span></label>
          <label class="check-item"><input v-model="form.is_pinned" type="checkbox" /> <span>سنجاق در صفحه اصلی</span></label>
          <label class="check-item"><input v-model="form.show_in_header" type="checkbox" /> <span>نمایش در نوار برگزیده‌های هدر</span></label>
        </div>
        <div style="grid-column: 1 / -1; display: flex; gap: 10px; align-items: center; flex-wrap: wrap">
          <button type="submit" class="btn btn-primary" :disabled="saving">
            {{
              saving
                ? 'در حال ارسال فایل‌ها و ذخیره...'
                : editingId
                  ? 'ذخیره تغییرات و پیوست‌ها'
                  : 'انتشار پست در کانال سایت'
            }}
          </button>
          <button type="button" class="btn btn-outline" :disabled="saving" @click="showForm = false; reset()">بستن</button>
          <span v-if="draftAttachments.length" class="muted text-sm tabular">
            {{ fmt(draftAttachments.length) }} پیوست ({{ formatFileSize(draftAttachments.reduce((s, a) => s + (a.attachment.size_bytes || 0), 0)) }})
          </span>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="search-box">
          <Search :size="15" class="search-icon" />
          <input v-model="searchQuery" class="input" placeholder="جستجو در عنوان یا خلاصه مطالب..." />
        </div>
        <div class="toolbar-group">
          <PersianDatePicker
            v-model:from-value="fromDate"
            v-model:to-value="toDate"
            range
            mode="iso"
            compact
            placeholder="بازه تاریخ انتشار..."
            @range-change="loadPosts"
          />
          <select v-model="categoryFilter" class="select" style="width: auto; min-width: 145px">
            <option value="">همه دسته‌ها</option>
            <option v-for="(label, key) in categoryLabels" :key="key" :value="key">{{ label }}</option>
          </select>
          <select v-model="statusFilter" class="select" style="width: auto; min-width: 135px">
            <option value="">همه وضعیت‌ها</option>
            <option value="published">منتشرشده</option>
            <option value="draft">پیش‌نویس</option>
          </select>
          <span class="muted tabular">{{ fmt(filteredPosts.length) }} مورد</span>
        </div>
      </div>

      <div v-if="loading" style="display: flex; flex-direction: column; gap: 10px">
        <div v-for="i in 4" :key="i" class="skeleton" style="height: 48px" />
      </div>

      <div v-else-if="filteredPosts.length === 0" class="empty-box">
        <Newspaper :size="28" class="muted" />
        <div class="empty-box-title">مطلبی با این مشخصات یافت نشد</div>
        <p class="muted" style="margin: 0">فیلترها را پاک کنید یا نخستین خبر مسجد را منتشر نمایید.</p>
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>عنوان مطلب</th>
              <th>دسته‌بندی</th>
              <th>پیوست‌ها</th>
              <th>بازدید</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filteredPosts" :key="p.id">
              <td>
                <div class="title-cell">
                  <strong>{{ p.title }}</strong>
                  <span v-if="p.is_pinned" class="pin-tag"><Pin :size="12" /> سنجاق‌شده</span>
                </div>
                <div v-if="p.summary" class="muted text-sm summary-trim">{{ p.summary }}</div>
                <div v-if="p.tags?.length" class="table-tags">
                  <span v-for="t in p.tags" :key="t" class="table-tag">#{{ t }}</span>
                </div>
              </td>
              <td><span class="badge badge-neutral">{{ catLabel(p.category) }}</span></td>
              <td class="tabular">
                <span v-if="p.attachments?.length" class="badge badge-blue">
                  <Paperclip :size="12" /> {{ fmt(p.attachments.length) }} فایل
                </span>
                <span v-else class="muted">—</span>
              </td>
              <td class="tabular">
                <span class="views-cell"><Eye :size="14" /> {{ fmt(p.views_count) }}</span>
              </td>
              <td>
                <span class="badge" :class="p.is_published ? 'badge-green' : 'badge-red'">
                  {{ p.is_published ? 'منتشرشده' : 'پیش‌نویس' }}
                </span>
              </td>
              <td>
                <div class="row-actions">
                  <button type="button" class="btn btn-outline btn-sm" @click="startEdit(p)">
                    <Edit3 :size="14" />
                    <span>ویرایش</span>
                  </button>
                  <button
                    type="button"
                    class="btn btn-danger btn-sm btn-icon"
                    :aria-label="`حذف ${p.title}`"
                    title="حذف مطلب"
                    @click="removePost(p.id)"
                  >
                    <Trash2 :size="14" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <CategoryManagerModal
      v-model:open="showCategoryModal"
      scope="news"
      :categories="newsCategories"
      @changed="onNewsCategoryChanged"
    />
  </AdminLayout>
</template>

<style scoped>
.check-row {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  padding: 6px 0;
}

.check-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.86rem;
  cursor: pointer;
}

.title-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pin-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--accent);
}

.summary-trim {
  max-width: 420px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
}

.views-cell {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  gap: 6px;
  align-items: center;
}

.table-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 5px;
}

.table-tag {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--primary);
  background: var(--primary-soft);
  padding: 1px 7px;
  border-radius: 6px;
}
</style>
