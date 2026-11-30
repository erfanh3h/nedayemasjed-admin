<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { Archive, Download, HardDriveUpload, History, KeyRound, RotateCcw, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { AdminRole, AdminUser, AuditLogItem, BackupSnapshotItem, PermissionMeta, RoleDefinition } from '../types'
import { formatIsoToJalaliDateTime } from '../utils/jalali'

const admins = ref<AdminUser[]>([])
const roles = ref<RoleDefinition[]>([])
const allPermissions = ref<PermissionMeta[]>([])
const logs = ref<AuditLogItem[]>([])
const backups = ref<BackupSnapshotItem[]>([])
const backupIncludeMedia = ref(true)
const backupBusy = ref(false)
const restoreMode = ref<'replace' | 'merge'>('replace')
const restoreFileInput = ref<HTMLInputElement | null>(null)
const logFromDate = ref('')
const logToDate = ref('')
const activeTab = ref<'admins' | 'roles' | 'logs' | 'backups' | 'security'>(
  adminStore.hasPermission('admins.manage') ? 'admins' : adminStore.hasAnyPermission(['audit.view', 'system.backup']) ? 'logs' : adminStore.hasPermission('system.backup') ? 'backups' : 'security',
)

const newAdmin = reactive({
  username: '',
  full_name: '',
  password: '',
  role: 'editor' as AdminRole,
  useCustomPerms: false,
  custom_permissions: [] as string[],
})

const editingAdmin = ref<AdminUser | null>(null)
const editForm = reactive({
  full_name: '',
  role: 'editor' as AdminRole,
  is_active: true,
  password: '',
  useCustomPerms: false,
  custom_permissions: [] as string[],
})

const pwForm = reactive({ current: '', next: '' })

watch(
  () => newAdmin.role,
  (r) => {
    const def = roles.value.find((x) => x.key === r)
    if (def && !newAdmin.useCustomPerms) {
      newAdmin.custom_permissions = def.permissions.includes('*')
        ? allPermissions.value.map((p) => p.key)
        : [...def.permissions]
    }
  },
)

const groupedPermissions = computed(() => {
  const map = new Map<string, PermissionMeta[]>()
  for (const p of allPermissions.value) {
    const group = p.group || 'سایر'
    if (!map.has(group)) map.set(group, [])
    map.get(group)!.push(p)
  }
  return Array.from(map.entries()).map(([group, items]) => ({ group, items }))
})

function toggleGroupPerms(target: string[], groupItems: PermissionMeta[]) {
  const keys = groupItems.map((i) => i.key)
  const allSelected = keys.every((k) => target.includes(k))
  if (allSelected) {
    for (const k of keys) {
      const idx = target.indexOf(k)
      if (idx !== -1) target.splice(idx, 1)
    }
  } else {
    for (const k of keys) {
      if (!target.includes(k)) target.push(k)
    }
  }
}

function applyRolePresetToEdit() {
  const def = roles.value.find((x) => x.key === editForm.role)
  if (!def) return
  editForm.custom_permissions = def.permissions.includes('*')
    ? allPermissions.value.map((p) => p.key)
    : [...def.permissions]
}

const SIDEBAR_PREVIEW_RULES: Array<{ label: string; anyPerm: string[] }> = [
  { label: 'داشبورد', anyPerm: ['dashboard.view'] },
  { label: 'نذورات و پرداخت نقدی', anyPerm: ['payments.view', 'payments.cash', 'payments.review', 'campaigns.manage'] },
  { label: 'رویدادها', anyPerm: ['events.manage', 'registrations.manage'] },
  { label: 'کانون نوجوانان', anyPerm: ['youth.manage', 'events.manage', 'registrations.manage'] },
  { label: 'پایگاه بسیج', anyPerm: ['basij.manage', 'events.manage', 'registrations.manage'] },
  { label: 'اخبار و اطلاعیه‌ها', anyPerm: ['posts.manage'] },
  { label: 'رسانه', anyPerm: ['media.manage'] },
  { label: 'کاربران و ارسال پیام', anyPerm: ['users.manage', 'messages.send'] },
  { label: 'مسئولین و معنوی', anyPerm: ['figures.manage', 'submissions.manage', 'posts.manage'] },
  { label: 'پیام‌ها و پرسش‌ها', anyPerm: ['submissions.manage'] },
  { label: 'تنظیمات سایت', anyPerm: ['settings.manage'] },
  { label: 'گزارش فعالیت مدیران', anyPerm: ['audit.view', 'system.backup'] },
]

function previewSections(perms: string[], role: AdminRole): string[] {
  if (role === 'superadmin' || perms.includes('*')) {
    return SIDEBAR_PREVIEW_RULES.map((r) => r.label).concat(['مدیران و بکاپ'])
  }
  return SIDEBAR_PREVIEW_RULES.filter((r) => r.anyPerm.some((p) => perms.includes(p))).map((r) => r.label)
}

function permLabel(key: string) {
  if (key === '*') return 'همه دسترسی‌ها'
  return allPermissions.value.find((p) => p.key === key)?.label || key
}

const actionLabels: Record<string, string> = {
  update_settings: 'ویرایش تنظیمات سایت',
  create_post: 'انتشار خبر جدید',
  update_post: 'ویرایش خبر',
  delete_post: 'حذف خبر',
  create_event: 'ایجاد رویداد',
  update_event: 'ویرایش رویداد',
  delete_event: 'حذف رویداد',
  edit_card_payment: 'ویرایش / رد فیش کارت به کارت',
  create_category: 'ایجاد دسته‌بندی جدید',
  delete_category: 'حذف دسته‌بندی',
  upload_cover: 'بارگذاری تصویر شاخص',
  upload_file: 'بارگذاری فایل فرم',
  upload_media: 'بارگذاری رسانه',
  update_media: 'ویرایش رسانه',
  delete_media: 'حذف رسانه',
  create_backup: 'ساخت نسخه پشتیبان',
  restore_backup: 'بازیابی نسخه پشتیبان',
  delete_backup: 'حذف نسخه پشتیبان',
  create_admin: 'ایجاد مدیر جدید',
  update_admin: 'ویرایش دسترسی مدیر',
  update_user_affiliation: 'تغییر عضویت تشکلی کاربر',
  toggle_user_active: 'تغییر وضعیت حساب کاربر',
  send_user_message: 'ارسال پیام به کاربر',
  update_submission: 'رسیدگی به پیام',
  verify_payment: 'بررسی پرداخت',
  record_cash_payment: 'ثبت پرداخت نقدی',
}

const entityLabels: Record<string, string> = {
  settings: 'تنظیمات',
  post: 'خبر',
  event: 'رویداد',
  media: 'رسانه',
  backup: 'پشتیبان',
  admin: 'مدیر',
  user: 'کاربر',
  submission: 'پیام',
  payment: 'پرداخت',
  campaign: 'پویش',
  figure: 'مسئول مسجد',
}

function actionLabel(a: string) {
  return actionLabels[a] || a
}

function entityLabel(e: string) {
  return entityLabels[e] || e
}

async function loadSystem() {
  const roleRes = await AdminApi.getRoles()
  roles.value = roleRes.roles
  allPermissions.value = roleRes.permissions
  const def = roles.value.find((x) => x.key === newAdmin.role)
  if (def) newAdmin.custom_permissions = [...def.permissions]
  if (adminStore.hasPermission('admins.manage')) {
    admins.value = (await AdminApi.getAdmins()).items
  }
  if (adminStore.hasAnyPermission(['audit.view', 'system.backup'])) {
    const logsRes = await AdminApi.getAuditLogs({
      from_date: logFromDate.value || undefined,
      to_date: logToDate.value || undefined,
    })
    logs.value = logsRes.items
  }
  if (adminStore.hasPermission('system.backup')) {
    const backupsRes = await AdminApi.getBackups()
    backups.value = backupsRes.items
  }
}

async function addAdmin() {
  try {
    await AdminApi.createAdmin({
      username: newAdmin.username,
      full_name: newAdmin.full_name,
      password: newAdmin.password,
      role: newAdmin.role,
      custom_permissions: newAdmin.useCustomPerms && newAdmin.role !== 'superadmin' ? newAdmin.custom_permissions : null,
    })
    adminStore.toast('مدیر جدید با سطح دسترسی انتخابی ایجاد شد.', 'success')
    newAdmin.username = ''
    newAdmin.full_name = ''
    newAdmin.password = ''
    newAdmin.useCustomPerms = false
    await loadSystem()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ایجاد مدیر', 'error')
  }
}

function startEditAdmin(a: AdminUser) {
  editingAdmin.value = a
  editForm.full_name = a.full_name
  editForm.role = a.role
  editForm.is_active = a.is_active
  editForm.password = ''
  editForm.useCustomPerms = Array.isArray(a.custom_permissions)
  editForm.custom_permissions = a.permissions.includes('*')
    ? allPermissions.value.map((p) => p.key)
    : [...a.permissions]
}

async function saveEditAdmin() {
  if (!editingAdmin.value) return
  try {
    await AdminApi.updateAdmin(editingAdmin.value.id, {
      full_name: editForm.full_name,
      role: editForm.role,
      is_active: editForm.is_active,
      password: editForm.password.trim() || undefined,
      custom_permissions:
        editForm.useCustomPerms && editForm.role !== 'superadmin' ? editForm.custom_permissions : undefined,
      reset_to_role_defaults: !editForm.useCustomPerms,
    })
    adminStore.toast('سطح دسترسی مدیر به‌روزرسانی شد.', 'success')
    editingAdmin.value = null
    await loadSystem()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ویرایش مدیر', 'error')
  }
}

async function toggleAdminStatus(a: AdminUser) {
  try {
    await AdminApi.updateAdmin(a.id, { is_active: !a.is_active })
    adminStore.toast('وضعیت حساب مدیر تغییر کرد.', 'info')
    await loadSystem()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا', 'error')
  }
}

async function changePw() {
  try {
    await AdminApi.changePassword(pwForm.current, pwForm.next)
    pwForm.current = ''
    pwForm.next = ''
    adminStore.toast('رمز عبور با موفقیت تغییر یافت.', 'success')
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا', 'error')
  }
}

function downloadBackup() {
  AdminApi.downloadAuthenticatedFile('/api/admin/system/backup', 'nedayemasjed-backup.json')
}

function downloadZipBackup() {
  AdminApi.downloadAuthenticatedFile('/api/admin/system/backup.zip', 'nedayemasjed-backup.zip')
}

function formatSize(bytes: number) {
  if (!bytes) return '۰ بایت'
  if (bytes < 1024) return `${bytes} بایت`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`
  return `${(bytes / (1024 * 1024)).toFixed(2)} مگابایت`
}

async function createServerBackup() {
  backupBusy.value = true
  try {
    const item = await AdminApi.createBackup(backupIncludeMedia.value)
    adminStore.toast(`نسخه پشتیبان ${item.filename} با موفقیت روی سرور ذخیره شد.`, 'success')
    backups.value = (await AdminApi.getBackups()).items
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در ایجاد بکاپ', 'error')
  } finally {
    backupBusy.value = false
  }
}

function downloadSavedSnapshot(filename: string) {
  AdminApi.downloadAuthenticatedFile(`/api/admin/system/backups/${encodeURIComponent(filename)}/download`, filename)
}

async function restoreSnapshot(filename: string) {
  const warnText =
    restoreMode.value === 'replace'
      ? `آیا مطمئن هستید که داده‌های فعلی سایت با نسخه «${filename}» جایگزین شوند؟ (حساب‌های مدیران حفظ می‌شود)`
      : `آیا داده‌های نسخه «${filename}» با داده‌های فعلی ادغام شوند؟`
  if (!window.confirm(warnText)) return
  backupBusy.value = true
  try {
    const res = await AdminApi.restoreSavedBackup(filename, restoreMode.value)
    adminStore.toast(
      `بازیابی انجام شد: ${res.restored_collections} بخش و ${res.restored_records} رکورد${res.restored_media_files ? ` (+ ${res.restored_media_files} فایل رسانه)` : ''}.`,
      'success',
    )
    await loadSystem()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در بازیابی بکاپ', 'error')
  } finally {
    backupBusy.value = false
  }
}

async function restoreFromUpload() {
  const file = restoreFileInput.value?.files?.[0]
  if (!file) {
    adminStore.toast('لطفاً فایل بکاپ (JSON یا ZIP) را انتخاب کنید.', 'error')
    return
  }
  const warnText =
    restoreMode.value === 'replace'
      ? `آیا داده‌های فعلی سایت با فایل «${file.name}» جایگزین شوند؟`
      : `آیا داده‌های فایل «${file.name}» با داده‌های فعلی ادغام شوند؟`
  if (!window.confirm(warnText)) return
  backupBusy.value = true
  try {
    const res = await AdminApi.restoreUploadedBackup(file, restoreMode.value)
    if (restoreFileInput.value) restoreFileInput.value.value = ''
    adminStore.toast(
      `بازیابی از فایل انجام شد: ${res.restored_collections} بخش و ${res.restored_records} رکورد${res.restored_media_files ? ` (+ ${res.restored_media_files} فایل رسانه)` : ''}.`,
      'success',
    )
    await loadSystem()
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در بازیابی فایل', 'error')
  } finally {
    backupBusy.value = false
  }
}

async function deleteSnapshot(filename: string) {
  if (!window.confirm(`نسخه پشتیبان «${filename}» حذف شود؟`)) return
  try {
    await AdminApi.deleteBackup(filename)
    adminStore.toast('فایل پشتیبان از سرور حذف شد.', 'info')
    backups.value = (await AdminApi.getBackups()).items
  } catch (err) {
    adminStore.toast(err instanceof Error ? err.message : 'خطا در حذف بکاپ', 'error')
  }
}

onMounted(loadSystem)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 class="page-title">مدیران، سطوح دسترسی و امنیت</h1>
        <p class="page-subtitle">
          نقش فعلی شما: <strong>{{ adminStore.roleLabel(adminStore.admin?.role) }}</strong>
        </p>
      </div>
      <div class="page-actions" style="display: flex; gap: 8px; flex-wrap: wrap">
        <button v-if="adminStore.hasPermission('system.backup')" type="button" class="btn btn-outline btn-sm" @click="downloadBackup">
          <Download :size="15" /> دانلود فایل داده
        </button>
        <button v-if="adminStore.hasPermission('system.backup')" type="button" class="btn btn-accent btn-sm" @click="downloadZipBackup">
          <Archive :size="15" /> دانلود بسته کامل با رسانه
        </button>
      </div>
    </div>

    <div class="seg-tabs" role="tablist">
      <button v-if="adminStore.hasPermission('admins.manage')" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'admins' }" @click="activeTab = 'admins'">
        <Users :size="15" /><span>مدیران سیستم</span>
      </button>
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'roles' }" @click="activeTab = 'roles'">
        <ShieldCheck :size="15" /><span>سطوح دسترسی (نقش‌ها)</span>
      </button>
      <button v-if="adminStore.hasPermission('system.backup')" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'backups' }" @click="activeTab = 'backups'">
        <Archive :size="15" /><span>پشتیبان‌گیری و بازیابی ({{ backups.length }})</span>
      </button>
      <button v-if="adminStore.hasAnyPermission(['audit.view', 'system.backup'])" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'logs' }" @click="activeTab = 'logs'">
        <History :size="15" /><span>گزارش وقایع مدیران</span>
      </button>
      <button type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'security' }" @click="activeTab = 'security'">
        <KeyRound :size="15" /><span>تغییر رمز عبور من</span>
      </button>
    </div>

    <!-- Tab 1: Admins Management -->
    <template v-if="activeTab === 'admins' && adminStore.hasPermission('admins.manage')">
      <div v-if="editingAdmin" class="card form-panel">
        <div class="card-header">
          <h2 class="card-title">ویرایش سطح دسترسی: {{ editingAdmin.username }}</h2>
          <button type="button" class="btn btn-outline btn-sm" @click="editingAdmin = null">بستن</button>
        </div>
        <form class="grid-2" @submit.prevent="saveEditAdmin">
          <div class="field"><label>نام و نام خانوادگی</label><input v-model="editForm.full_name" class="input" required /></div>
          <div class="field">
            <label>نقش</label>
            <select
              v-model="editForm.role"
              class="select"
              :disabled="editingAdmin.id === adminStore.admin?.id"
              @change="!editForm.useCustomPerms && applyRolePresetToEdit()"
            >
              <option v-for="r in roles" :key="r.key" :value="r.key">{{ r.label }}</option>
            </select>
          </div>
          <div class="field"><label>رمز عبور جدید (اختیاری)</label><input v-model="editForm.password" type="password" class="input" placeholder="خالی بگذارید اگر تغییر نمی‌کند" /></div>
          <div style="display: flex; flex-direction: column; justify-content: center; gap: 8px; font-size: 0.86rem">
            <label style="display: inline-flex; align-items: center; gap: 6px">
              <input v-model="editForm.is_active" type="checkbox" :disabled="editingAdmin.id === adminStore.admin?.id" />
              حساب فعال باشد
            </label>
            <label v-if="editForm.role !== 'superadmin'" style="display: inline-flex; align-items: center; gap: 6px">
              <input v-model="editForm.useCustomPerms" type="checkbox" />
              مجوزهای سفارشی به جای پیش‌فرض نقش ({{ editForm.custom_permissions.length }} مجوز فعال)
            </label>
          </div>
          <div v-if="editForm.useCustomPerms && editForm.role !== 'superadmin'" class="perm-groups-wrap" style="grid-column: 1 / -1">
            <div class="perm-preview-bar">
              <span class="muted text-sm">بخش‌های قابل مشاهده در منو:</span>
              <span v-for="sec in previewSections(editForm.custom_permissions, editForm.role)" :key="sec" class="badge badge-green">
                {{ sec }}
              </span>
              <span v-if="!previewSections(editForm.custom_permissions, editForm.role).length" class="muted text-sm">فقط تغییر رمز عبور</span>
            </div>
            <div class="perm-groups-grid">
              <div v-for="grp in groupedPermissions" :key="grp.group" class="perm-group-card">
                <div class="perm-group-head">
                  <strong>{{ grp.group }}</strong>
                  <button
                    type="button"
                    class="perm-group-toggle"
                    @click="toggleGroupPerms(editForm.custom_permissions, grp.items)"
                  >
                    {{ grp.items.every((i) => editForm.custom_permissions.includes(i.key)) ? 'لغو همه' : 'انتخاب همه' }}
                  </button>
                </div>
                <label v-for="perm in grp.items" :key="perm.key" class="perm-check">
                  <input v-model="editForm.custom_permissions" type="checkbox" :value="perm.key" />
                  <span>{{ perm.label }}</span>
                </label>
              </div>
            </div>
          </div>
          <div><button type="submit" class="btn btn-primary">ذخیره تغییرات مدیر</button></div>
        </form>
      </div>

      <div class="grid-2" style="margin-bottom: 20px">
        <div class="card">
          <div class="card-header"><h2 class="card-title"><UserPlus :size="17" /> افزودن مدیر جدید</h2></div>
          <form style="display: flex; flex-direction: column; gap: 12px" @submit.prevent="addAdmin">
            <div class="field"><label>نام کاربری *</label><input v-model="newAdmin.username" class="input" dir="ltr" placeholder="media_editor" required /></div>
            <div class="field"><label>نام و نام خانوادگی *</label><input v-model="newAdmin.full_name" class="input" required /></div>
            <div class="field"><label>رمز عبور *</label><input v-model="newAdmin.password" type="password" minlength="6" class="input" required /></div>
            <div class="field">
              <label>نقش</label>
              <select v-model="newAdmin.role" class="select">
                <option v-for="r in roles" :key="r.key" :value="r.key">{{ r.label }}</option>
              </select>
            </div>
            <label v-if="newAdmin.role !== 'superadmin'" style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.85rem">
              <input v-model="newAdmin.useCustomPerms" type="checkbox" /> سفارشی‌سازی دقیق مجوزها
            </label>
            <div v-if="newAdmin.useCustomPerms && newAdmin.role !== 'superadmin'" class="perm-groups-wrap">
              <div class="perm-preview-bar">
                <span class="muted text-sm">منوی قابل مشاهده ({{ newAdmin.custom_permissions.length }} مجوز):</span>
                <span v-for="sec in previewSections(newAdmin.custom_permissions, newAdmin.role)" :key="sec" class="badge badge-green">
                  {{ sec }}
                </span>
              </div>
              <div class="perm-groups-grid">
                <div v-for="grp in groupedPermissions" :key="grp.group" class="perm-group-card">
                  <div class="perm-group-head">
                    <strong>{{ grp.group }}</strong>
                    <button
                      type="button"
                      class="perm-group-toggle"
                      @click="toggleGroupPerms(newAdmin.custom_permissions, grp.items)"
                    >
                      {{ grp.items.every((i) => newAdmin.custom_permissions.includes(i.key)) ? 'لغو همه' : 'انتخاب همه' }}
                    </button>
                  </div>
                  <label v-for="perm in grp.items" :key="perm.key" class="perm-check">
                    <input v-model="newAdmin.custom_permissions" type="checkbox" :value="perm.key" />
                    <span>{{ perm.label }}</span>
                  </label>
                </div>
              </div>
            </div>
            <button type="submit" class="btn btn-primary">ایجاد مدیر جدید</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">فهرست مدیران سیستم ({{ admins.length }})</h2></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>مدیر</th><th>نقش</th><th>وضعیت</th><th>عملیات</th></tr></thead>
              <tbody>
                <tr v-for="a in admins" :key="a.id">
                  <td>
                    <strong>{{ a.full_name }}</strong>
                    <div class="muted text-sm" dir="ltr">{{ a.username }}</div>
                  </td>
                  <td>
                    <span class="badge badge-neutral">{{ adminStore.roleLabel(a.role) }}</span>
                    <div class="muted text-sm tabular" style="margin-top: 3px">
                      {{ a.permissions?.includes('*') ? 'دسترسی کامل' : `${a.permissions?.length || 0} مجوز` }}
                      <span v-if="Array.isArray(a.custom_permissions)"> · سفارشی</span>
                    </div>
                  </td>
                  <td>
                    <span class="badge" :class="a.is_active ? 'badge-green' : 'badge-red'">
                      {{ a.is_active ? 'فعال' : 'غیرفعال' }}
                    </span>
                  </td>
                  <td>
                    <div style="display: flex; gap: 6px; flex-wrap: wrap">
                      <button type="button" class="btn btn-outline btn-sm" @click="startEditAdmin(a)">دسترسی</button>
                      <button v-if="a.id !== adminStore.admin?.id" type="button" class="btn btn-danger btn-sm" @click="toggleAdminStatus(a)">
                        {{ a.is_active ? 'غیرفعال' : 'فعال' }}
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>

    <!-- Tab 2: Role Definitions -->
    <div v-else-if="activeTab === 'roles'" class="card">
      <div class="card-header"><h2 class="card-title"><ShieldCheck :size="17" /> سطوح دسترسی تعریف‌شده در سیستم</h2></div>
      <div class="roles-grid">
        <div v-for="r in roles" :key="r.key" class="role-card">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px">
            <strong>{{ r.label }}</strong>
            <span class="badge badge-neutral" dir="ltr">{{ r.key }}</span>
          </div>
          <p class="muted text-sm" style="margin: 8px 0 12px">{{ r.description }}</p>
          <div class="perm-chips">
            <span v-for="p in r.permissions" :key="p" class="badge badge-blue">
              {{ permLabel(p) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab 3: Backups & Restore -->
    <div v-else-if="activeTab === 'backups' && adminStore.hasPermission('system.backup')" class="backup-stack">
      <div class="backup-top-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title"><Archive :size="17" /> ایجاد اسنپ‌شات روی سرور</h2>
              <p class="card-desc">ذخیره نسخه پشتیبان از کل پایگاه‌داده (و فایل‌های رسانه در صورت انتخاب) داخل پوشه بکاپ سرور</p>
            </div>
          </div>
          <div style="display: flex; flex-direction: column; gap: 14px">
            <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.9rem">
              <input v-model="backupIncludeMedia" type="checkbox" />
              <span>بسته‌بندی همراه با فایل‌های رسانه (بسته کامل فشرده)</span>
            </label>
            <div style="display: flex; gap: 10px; flex-wrap: wrap">
              <button type="button" class="btn btn-primary" :disabled="backupBusy" @click="createServerBackup">
                <Archive :size="15" /> {{ backupBusy ? 'در حال ساخت بکاپ...' : 'ساخت و ذخیره بکاپ جدید' }}
              </button>
              <button type="button" class="btn btn-outline" @click="downloadBackup">
                <Download :size="15" /> دانلود فایل داده
              </button>
              <button type="button" class="btn btn-outline" @click="downloadZipBackup">
                <Download :size="15" /> دانلود بسته کامل با رسانه
              </button>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title"><HardDriveUpload :size="17" /> بازیابی از فایل بکاپ</h2>
              <p class="card-desc">بارگذاری فایل پشتیبان برای بازیابی کامل داده‌ها و رسانه‌های سایت</p>
            </div>
          </div>
          <div style="display: flex; flex-direction: column; gap: 12px">
            <div class="field">
              <label>حالت بازیابی</label>
              <select v-model="restoreMode" class="select">
                <option value="replace">جایگزینی کامل داده‌ها (حساب مدیران حفظ می‌شود)</option>
                <option value="merge">ادغام بدون حذف رکوردهای فعلی</option>
              </select>
            </div>
            <div class="field">
              <label>انتخاب فایل پشتیبان</label>
              <input ref="restoreFileInput" type="file" accept=".json,.zip" class="input" />
            </div>
            <div>
              <button type="button" class="btn btn-accent" :disabled="backupBusy" @click="restoreFromUpload">
                <RotateCcw :size="15" /> {{ backupBusy ? 'در حال بازیابی...' : 'اجرای بازیابی از فایل' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title"><Archive :size="17" /> نسخه‌های پشتیبان ذخیره‌شده روی سرور ({{ backups.length }})</h2>
            <p class="card-desc">حالت بازیابی انتخابی فعلی: <strong>{{ restoreMode === 'replace' ? 'جایگزینی کامل' : 'ادغام' }}</strong></p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>نام فایل</th>
                <th>فرمت</th>
                <th>حجم</th>
                <th>تعداد بخش / رکورد</th>
                <th>تاریخ ساخت</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in backups" :key="b.filename">
                <td dir="ltr"><code>{{ b.filename }}</code></td>
                <td><span class="badge" :class="b.format === 'zip' ? 'badge-blue' : 'badge-neutral'">{{ b.format === 'zip' ? 'بسته کامل + رسانه' : 'فایل داده' }}</span></td>
                <td class="tabular">{{ formatSize(b.size_bytes) }}</td>
                <td class="tabular">
                  {{ b.collections_count ?? '—' }} بخش / {{ b.total_records ?? '—' }} رکورد
                </td>
                <td class="tabular">{{ formatIsoToJalaliDateTime(b.created_at) }}</td>
                <td>
                  <div style="display: flex; gap: 6px; flex-wrap: wrap">
                    <button type="button" class="btn btn-outline btn-sm" @click="downloadSavedSnapshot(b.filename)">
                      <Download :size="13" /> دانلود
                    </button>
                    <button type="button" class="btn btn-accent btn-sm" :disabled="backupBusy" @click="restoreSnapshot(b.filename)">
                      <RotateCcw :size="13" /> بازیابی
                    </button>
                    <button type="button" class="btn btn-danger btn-sm btn-icon" :aria-label="`حذف ${b.filename}`" @click="deleteSnapshot(b.filename)">
                      <Trash2 :size="13" />
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!backups.length">
                <td colspan="6" class="muted" style="text-align: center; padding: 24px">
                  هنوز نسخه پشتیبانی روی سرور ذخیره نشده است. از بخش بالا نخستین اسنپ‌شات را ایجاد کنید.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Tab 4: Audit Logs -->
    <div v-else-if="activeTab === 'logs' && adminStore.hasAnyPermission(['audit.view', 'system.backup'])" class="card">
      <div class="card-header">
        <h2 class="card-title"><History :size="17" /> گزارش وقایع مدیران</h2>
        <PersianDatePicker
          v-model:from-value="logFromDate"
          v-model:to-value="logToDate"
          range
          mode="iso"
          compact
          placeholder="بازه تاریخ وقایع..."
          @range-change="loadSystem"
        />
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>مدیر</th><th>عملیات</th><th>موجودیت</th><th>زمان</th></tr></thead>
          <tbody>
            <tr v-for="l in logs" :key="l.id">
              <td><strong>{{ l.admin_username }}</strong></td>
              <td><span class="badge badge-neutral">{{ actionLabel(l.action) }}</span></td>
              <td class="tabular">{{ entityLabel(l.entity_type) }}</td>
              <td class="tabular">{{ formatIsoToJalaliDateTime(l.created_at) }}</td>
            </tr>
            <tr v-if="!logs.length"><td colspan="4" class="muted" style="text-align: center; padding: 24px">گزارشی ثبت نشده است.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Tab 4: Change My Password -->
    <div v-else class="card" style="max-width: 480px">
      <div class="card-header"><h2 class="card-title"><KeyRound :size="17" /> تغییر رمز عبور حساب من</h2></div>
      <form style="display: flex; flex-direction: column; gap: 14px" @submit.prevent="changePw">
        <div class="field"><label>رمز عبور فعلی *</label><input v-model="pwForm.current" type="password" class="input" required /></div>
        <div class="field"><label>رمز عبور جدید (حداقل ۶ کاراکتر) *</label><input v-model="pwForm.next" type="password" minlength="6" class="input" required /></div>
        <button type="submit" class="btn btn-primary">به‌روزرسانی رمز عبور</button>
      </form>
    </div>
  </AdminLayout>
</template>

<style scoped>
.roles-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 14px;
}

.role-card {
  padding: 16px;
  border-radius: 12px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-subtle);
}

.perm-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.backup-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.backup-top-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: 16px;
}

.perm-box {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 8px;
  padding: 12px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-subtle);
}

.perm-check {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.82rem;
  font-weight: 500;
}

.perm-groups-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.perm-preview-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 9px 12px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-subtle);
}

.perm-groups-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}

.perm-group-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 11px 12px;
  border-radius: 11px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border-subtle);
}

.perm-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.82rem;
}

.perm-group-toggle {
  border: none;
  background: transparent;
  color: var(--primary);
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
}

.perm-group-toggle:hover {
  text-decoration: underline;
}
</style>
