<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Plus, Trash2 } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { PostItem } from '../types'

const posts = ref<PostItem[]>([])
const showForm = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({
  title: '',
  summary: '',
  content: '',
  category: 'news' as PostItem['category'],
  cover_image_url: '',
  eitaa_message_url: 'https://eitaa.com/nedayemasjed',
  tags_text: '',
  is_pinned: false,
  is_published: true,
  show_in_header: false,
})

function reset() {
  editingId.value = null
  form.title = ''
  form.summary = ''
  form.content = ''
  form.category = 'news'
  form.cover_image_url = ''
  form.eitaa_message_url = 'https://eitaa.com/nedayemasjed'
  form.tags_text = ''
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
  form.tags_text = (p.tags || []).join('، ')
  form.is_pinned = p.is_pinned
  form.is_published = p.is_published
  form.show_in_header = Boolean(p.show_in_header)
  showForm.value = true
}

async function loadPosts() {
  posts.value = (await AdminApi.getPosts()).items
}

async function savePost() {
  const payload = {
    title: form.title,
    summary: form.summary,
    content: form.content,
    category: form.category,
    cover_image_url: form.cover_image_url,
    eitaa_message_url: form.eitaa_message_url,
    tags: form.tags_text.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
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
      <h1 style="margin: 0">مدیریت اخبار، اطلاعیه‌ها و بازنشر ایتا</h1>
      <button class="btn btn-accent" @click="reset(); showForm = !showForm">
        <Plus :size="16" /> {{ showForm ? 'بستن' : 'مطلب جدید' }}
      </button>
    </div>

    <div v-if="showForm" class="card" style="margin-bottom: 20px">
      <form class="form-grid" @submit.prevent="savePost">
        <div class="field"><label>عنوان *</label><input v-model="form.title" class="input" required /></div>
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
        <div class="field"><label>لینک تصویر کاور</label><input v-model="form.cover_image_url" class="input" dir="ltr" /></div>
        <div class="field"><label>لینک پیام ایتا</label><input v-model="form.eitaa_message_url" class="input" dir="ltr" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>خلاصه</label><input v-model="form.summary" class="input" /></div>
        <div class="field" style="grid-column: 1 / -1"><label>متن کامل *</label><textarea v-model="form.content" class="textarea" rows="5" required /></div>
        <div style="grid-column: 1 / -1; display: flex; gap: 16px; flex-wrap: wrap">
          <label style="display: flex; align-items: center; gap: 6px"><input v-model="form.is_published" type="checkbox" /> منتشرشده</label>
          <label style="display: flex; align-items: center; gap: 6px"><input v-model="form.is_pinned" type="checkbox" /> سنجاق در صفحه اصلی</label>
          <label style="display: flex; align-items: center; gap: 6px"><input v-model="form.show_in_header" type="checkbox" /> نمایش در هدر اصلی سایت</label>
        </div>
        <div><button type="submit" class="btn btn-primary">ذخیره مطلب</button></div>
      </form>
    </div>

    <div class="card table-wrap">
      <table>
        <thead><tr><th>عنوان</th><th>دسته</th><th>بازدید</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          <tr v-for="p in posts" :key="p.id">
            <td><strong>{{ p.title }}</strong></td>
            <td><span class="badge">{{ p.category }}</span></td>
            <td>{{ p.views_count }}</td>
            <td><span class="badge" :class="p.is_published ? 'badge-green' : 'badge-red'">{{ p.is_published ? 'منتشر' : 'پیش‌نویس' }}</span></td>
            <td style="display: flex; gap: 6px">
              <button class="btn btn-outline btn-sm" @click="startEdit(p)">ویرایش</button>
              <button class="btn btn-danger btn-sm" @click="removePost(p.id)"><Trash2 :size="14" /></button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </AdminLayout>
</template>

<style scoped>
.page-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
</style>
