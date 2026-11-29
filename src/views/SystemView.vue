<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { Download, KeyRound, ShieldCheck, UserPlus } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { AdminRole, AdminUser, AuditLogItem, PermissionMeta, RoleDefinition } from '../types'

const admins = ref<AdminUser[]>([])
const roles = ref<RoleDefinition[]>([])
const allPermissions = ref<PermissionMeta[]>([])
const logs = ref<AuditLogItem[]>([])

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

async function loadSystem() {
  const roleRes = await AdminApi.getRoles()
  roles.value = roleRes.roles
  allPermissions.value = roleRes.permissions

  const def = roles.value.find((x) => x.key === newAdmin.role)
  if (def) newAdmin.custom_permissions = [...def.permissions]

  if (adminStore.hasPermission('admins.manage')) {
    admins.value = (await AdminApi.getAdmins()).items
  }
  if (adminStore.hasPermission('system.backup')) {
    logs.value = (await AdminApi.getAuditLogs()).items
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

onMounted(loadSystem)
</script>

<template>
  <AdminLayout>
    <div class="page-head">
      <div>
        <h1 style="margin: 0">مدیریت سطوح دسترسی، مدیران و امنیت</h1>
        <p class="muted" style="margin: 4px 0 0">
          نقش فعلی شما: <strong>{{ adminStore.roleLabel(adminStore.admin?.role) }}</strong>
        </p>
      </div>
      <button v-if="adminStore.hasPermission('system.backup')" class="btn btn-accent" @click="downloadBackup">
        <Download :size="16" /> دانلود بکاپ کامل JSON
      </button>
    </div>

    <!-- Role Levels Reference -->
    <div class="card" style="margin-bottom: 20px">
      <h3 style="margin-top: 0"><ShieldCheck :size="18" style="vertical-align: middle" /> سطوح دسترسی تعریف‌شده در سیستم</h3>
      <div class="roles-grid">
        <div v-for="r in roles" :key="r.key" class="role-card">
          <div style="display: flex; justify-content: space-between; align-items: center">
            <strong>{{ r.label }}</strong>
            <span class="badge" dir="ltr">{{ r.key }}</span>
          </div>
          <p class="muted" style="margin: 6px 0 10px; font-size: 0.82rem">{{ r.description }}</p>
          <div class="perm-chips">
            <span v-for="p in r.permissions" :key="p" class="badge badge-blue" dir="ltr">
              {{ p === '*' ? 'ALL (*)' : p }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 style="margin-top: 0"><KeyRound :size="17" style="vertical-align: middle" /> تغییر رمز عبور من</h3>
        <form style="display: flex; flex-direction: column; gap: 10px" @submit.prevent="changePw">
          <input v-model="pwForm.current" type="password" class="input" placeholder="رمز فعلی" required />
          <input v-model="pwForm.next" type="password" minlength="6" class="input" placeholder="رمز جدید (حداقل ۶ کاراکتر)" required />
          <button type="submit" class="btn btn-primary">تغییر رمز عبور</button>
        </form>
      </div>

      <div v-if="adminStore.hasPermission('admins.manage')" class="card">
        <h3 style="margin-top: 0"><UserPlus :size="17" style="vertical-align: middle" /> افزودن مدیر جدید</h3>
        <form style="display: flex; flex-direction: column; gap: 10px" @submit.prevent="addAdmin">
          <input v-model="newAdmin.username" class="input" dir="ltr" placeholder="username (مثلاً media_editor)" required />
          <input v-model="newAdmin.full_name" class="input" placeholder="نام و نام خانوادگی" required />
          <input v-model="newAdmin.password" type="password" minlength="6" class="input" placeholder="رمز عبور (حداقل ۶ کاراکتر)" required />
          <select v-model="newAdmin.role" class="select">
            <option v-for="r in roles" :key="r.key" :value="r.key">{{ r.label }}</option>
          </select>

          <label v-if="newAdmin.role !== 'superadmin'" style="display: flex; align-items: center; gap: 8px; font-size: 0.86rem">
            <input v-model="newAdmin.useCustomPerms" type="checkbox" />
            <span>سفارشی‌سازی دقیق مجوزها برای این مدیر</span>
          </label>

          <div v-if="newAdmin.useCustomPerms && newAdmin.role !== 'superadmin'" class="perm-box">
            <label v-for="perm in allPermissions" :key="perm.key" class="perm-check">
              <input v-model="newAdmin.custom_permissions" type="checkbox" :value="perm.key" />
              <span>{{ perm.label }}</span>
            </label>
          </div>

          <button type="submit" class="btn btn-accent">ایجاد مدیر</button>
        </form>
      </div>
    </div>

    <!-- Edit Existing Admin Modal/Panel -->
    <div v-if="editingAdmin && adminStore.hasPermission('admins.manage')" class="card" style="margin-top: 20px; border-color: var(--accent)">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px">
        <h3 style="margin: 0">ویرایش سطح دسترسی: {{ editingAdmin.username }}</h3>
        <button class="btn btn-outline btn-sm" @click="editingAdmin = null">بستن</button>
      </div>
      <form class="grid-2" @submit.prevent="saveEditAdmin">
        <div class="field"><label>نام و نام خانوادگی</label><input v-model="editForm.full_name" class="input" required /></div>
        <div class="field">
          <label>سطح دسترسی (نقش)</label>
          <select v-model="editForm.role" class="select">
            <option v-for="r in roles" :key="r.key" :value="r.key">{{ r.label }}</option>
          </select>
        </div>
        <div class="field"><label>رمز عبور جدید (اختیاری)</label><input v-model="editForm.password" type="password" class="input" placeholder="خالی بگذارید اگر تغییر نمی‌کند" /></div>
        <div style="display: flex; flex-direction: column; justify-content: center; gap: 8px">
          <label><input v-model="editForm.is_active" type="checkbox" /> حساب فعال باشد</label>
          <label v-if="editForm.role !== 'superadmin'"><input v-model="editForm.useCustomPerms" type="checkbox" /> استفاده از مجوزهای سفارشی به جای پیش‌فرض نقش</label>
        </div>

        <div v-if="editForm.useCustomPerms && editForm.role !== 'superadmin'" class="perm-box" style="grid-column: 1 / -1">
          <label v-for="perm in allPermissions" :key="perm.key" class="perm-check">
            <input v-model="editForm.custom_permissions" type="checkbox" :value="perm.key" />
            <span>{{ perm.label }}</span>
          </label>
        </div>

        <div><button type="submit" class="btn btn-primary">ذخیره تغییرات مدیر</button></div>
      </form>
    </div>

    <!-- Admins List -->
    <div v-if="adminStore.hasPermission('admins.manage')" class="card table-wrap" style="margin-top: 20px">
      <h3 style="margin-top: 0">فهرست مدیران سیستم ({{ admins.length }})</h3>
      <table>
        <thead><tr><th>نام کاربری</th><th>نام</th><th>نقش</th><th>نوع مجوز</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          <tr v-for="a in admins" :key="a.id">
            <td dir="ltr"><strong>{{ a.username }}</strong></td>
            <td>{{ a.full_name }}</td>
            <td><span class="badge">{{ adminStore.roleLabel(a.role) }}</span></td>
            <td>
              <span class="badge badge-blue">
                {{ a.role === 'superadmin' ? 'کامل (*)' : a.custom_permissions ? `سفارشی (${a.permissions.length})` : `پیش‌فرض نقش (${a.permissions.length})` }}
              </span>
            </td>
            <td><span class="badge" :class="a.is_active ? 'badge-green' : 'badge-red'">{{ a.is_active ? 'فعال' : 'غیرفعال' }}</span></td>
            <td style="display: flex; gap: 6px; flex-wrap: wrap">
              <button class="btn btn-outline btn-sm" @click="startEditAdmin(a)">تنظیم دسترسی</button>
              <button
                v-if="a.id !== adminStore.admin?.id"
                class="btn btn-danger btn-sm"
                @click="toggleAdminStatus(a)"
              >
                {{ a.is_active ? 'غیرفعال‌سازی' : 'فعال‌سازی' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="adminStore.hasPermission('system.backup')" class="card table-wrap" style="margin-top: 20px">
      <h3 style="margin-top: 0">گزارش وقایع مدیران (Audit Logs)</h3>
      <table>
        <thead><tr><th>مدیر</th><th>عملیات</th><th>موجودیت</th><th>زمان</th></tr></thead>
        <tbody>
          <tr v-for="l in logs" :key="l.id">
            <td>{{ l.admin_username }}</td>
            <td><span class="badge">{{ l.action }}</span></td>
            <td>{{ l.entity_type }} ({{ l.entity_id }})</td>
            <td dir="ltr">{{ l.created_at }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </AdminLayout>
</template>

<style scoped>
.page-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.roles-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
.role-card {
  padding: 14px; border-radius: 12px; background: var(--bg-surface-2); border: 1px solid var(--border-subtle);
}
.perm-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.perm-box {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px;
  padding: 12px; border-radius: 10px; background: var(--bg-surface-2); border: 1px solid var(--border-subtle);
}
.perm-check { display: flex; align-items: center; gap: 7px; font-size: 0.82rem; font-weight: 500; }
</style>
