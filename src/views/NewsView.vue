<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Edit3, Eye, Newspaper, Pin, Plus, Search, Trash2, X } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import CoverImageUploader from '../components/CoverImageUploader.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { PostItem } from '../types'

const posts = ref<PostItem[]>([])
const loading = ref(true)
const showForm = ref(false)
const editingId = ref<string | null>(null)
const searchQuery = ref('')
const categoryFilter = ref('')
const statusFilter = ref('')

const form = reactive({
  title: '',
  summary: '',
  content: '',
  category: 'news' as PostItem['category'],
  cover_image_url: '',
  eitaa_message_url: '',
  is_pinned: false,
  is_published: true,
  show_in_header: false,
})

const categoryLabels: Record<string, string> = {
  news: 'اخبار',
  announcement: 'اطلاعیه',
  cultural: 'فرهنگی',
  speech: 'سخنرانی',
  eitaa: 'بازنشر ایتا',
}

function catLabel(cat: string) {
  return categoryLabels[cat] || cat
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
    return p.title.toLowerCase().includes(q) || (p.summary || '').toLowerCase().includes(q)
  })
})

function reset() {
  editingId.value = null
  form.title = ''
  form.summary = ''
  form.content = ''
  form.category = 'news'
  form.cover_image_url = ''
  form.eitaa_message_url = ''
  form.is_pinned = false
  form.is_published = true
  form.show_in_header = false
}

function startEdit(p: PostItem) {
  editingId.value = p.id
  form.title = p.title
  form.summary = p.summary
  form.content = p.content
  form.category = p.category
  form.cover_image_url = p.cover_image_url
  form.eitaa_message_url = p.eitaa_message_url
  form.is_pinned = p.is_pinned
  form.is_published = p.is_published
  form.show_in_header = Boolean(p.show_in_header)
  showForm.value = true
}

async function loadPosts() {
  loading.value = true
  try {
    posts.value = (await AdminApi.getPosts()).items
  } finally {
    loading.value = false
  }
}

async function savePost() {
  const payload = {
    title: form.title,
    summary: form.summary,
    content: form.content,
    category: form.category,
    cover_image_url: form.cover_image_url,
    eitaa_message_url: form.eitaa_message_url,
    is_pinned: form.is_pinned,
    is_published: form.is_published,
    show_in_header: form.show_in_header,
  }
  if (editingId.value) {
    await AdminApi.updatePost(editingId.value, payload)
    adminStore.toast('مطلب ویرایش شد.', 'success')
  } else {
    await AdminApi.createPost(payload)
    adminStore.toast('مطلب جدید منتشر شد.', 'success')
  }
  showForm.value = false
  reset()
  await loadPosts()
}

async function removePost(id: string) {
  await AdminApi.deletePost(id)
  adminStore.toast('مطلب حذف شد.', 'info')
  await loadPosts()
}

onMounted(loadPosts)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">اخبار، اطلاعیه‌ها و بازنشر ایتا</h1>
        <p class="page-subtitle">مدیریت انتشار مطالب، پین صفحه اصلی و اعلان‌های هدر سایت</p>
      </div>
      <div class="page-actions">
        <button
          type="button"
          class="btn"
          :class="showForm ? 'btn-outline' : 'btn-accent'"
          @click="reset(); showForm = !showForm"
        >
          <X v-if="showForm" :size="16" />
          <Plus v-else :size="16" />
          <span>{{ showForm ? 'بستن فرم' : 'مطلب جدید' }}</span>
        </button>
      </div>
    </div>

    <div v-if="showForm" class="card form-panel">
      <div class="card-header">
        <h2 class="card-title">{{ editingId ? 'ویرایش مطلب' : 'انتشار مطلب جدید' }}</h2>
        <button type="button" class="btn btn-ghost btn-sm" @click="showForm = false; reset()">انصراف</button>
      </div>

      <form class="form-grid" @submit.prevent="savePost">
        <div class="field">
          <label>عنوان مطلب *</label>
          <input v-model="form.title" class="input" placeholder="عنوان خبر یا اطلاعیه..." required />
        </div>
        <div class="field">
          <label>دسته‌بندی</label>
          <select v-model="form.category" class="select">
            <option value="news">اخبار</option>
            <option value="announcement">اطلاعیه</option>
            <option value="cultural">فرهنگی</option>
            <option value="speech">سخنرانی</option>
            <option value="eitaa">بازنشر ایتا</option>
          </select>
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <CoverImageUploader
            v-model="form.cover_image_url"
            category="news"
            :title="form.title"
            label="تصویر شاخص خبر (آپلود مستقیم یا لینک)"
          />
        </div>
        <div class="field">
          <label>لینک پیام ایتا (اختیاری)</label>
          <input v-model="form.eitaa_message_url" class="input" dir="ltr" placeholder="https://eitaa.com/..." />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <label>خلاصه خبر</label>
          <input v-model="form.summary" class="input" placeholder="توضیح کوتاه برای کارت‌های پیش‌نمایش" />
        </div>
        <div class="field" style="grid-column: 1 / -1">
          <label>متن کامل *</label>
          <textarea v-model="form.content" class="textarea" rows="5" placeholder="متن کامل خبر یا اطلاعیه..." required />
        </div>
        <div class="check-row" style="grid-column: 1 / -1">
          <label class="check-item"><input v-model="form.is_published" type="checkbox" /> <span>منتشرشده</span></label>
          <label class="check-item"><input v-model="form.is_pinned" type="checkbox" /> <span>سنجاق در صفحه اصلی</span></label>
          <label class="check-item"><input v-model="form.show_in_header" type="checkbox" /> <span>نمایش در نوار برگزیده‌های هدر</span></label>
        </div>
        <div style="grid-column: 1 / -1; display: flex; gap: 10px">
          <button type="submit" class="btn btn-primary">{{ editingId ? 'ذخیره تغییرات' : 'انتشار مطلب' }}</button>
          <button type="button" class="btn btn-outline" @click="showForm = false; reset()">بستن</button>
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
          <select v-model="categoryFilter" class="select" style="width: auto; min-width: 145px">
            <option value="">همه دسته‌ها</option>
            <option value="news">اخبار</option>
            <option value="announcement">اطلاعیه</option>
            <option value="cultural">فرهنگی</option>
            <option value="speech">سخنرانی</option>
            <option value="eitaa">بازنشر ایتا</option>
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
              </td>
              <td><span class="badge badge-neutral">{{ catLabel(p.category) }}</span></td>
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
</style>
