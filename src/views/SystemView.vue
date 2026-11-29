<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { Download, History, KeyRound, ShieldCheck, UserPlus, Users } from 'lucide-vue-next'
import AdminLayout from '../components/AdminLayout.vue'
import PersianDatePicker from '../components/PersianDatePicker.vue'
import { AdminApi } from '../services/adminApi'
import { adminStore } from '../stores/adminStore'
import type { AdminRole, AdminUser, AuditLogItem, PermissionMeta, RoleDefinition } from '../types'

const admins = ref<AdminUser[]>([])
const roles = ref<RoleDefinition[]>([])
const allPermissions = ref<PermissionMeta[]>([])
const logs = ref<AuditLogItem[]>([])
const logFromDate = ref('')
const logToDate = ref('')
const activeTab = ref<'admins' | 'roles' | 'logs' | 'security'>(
  adminStore.hasPermission('admins.manage') ? 'admins' : 'security',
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
    logs.value = (
      await AdminApi.getAuditLogs({
        from_date: logFromDate.value || undefined,
        to_date: logToDate.value || undefined,
      })
    ).items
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
        <h1 class="page-title">مدیران، سطوح دسترسی و امنیت</h1>
        <p class="page-subtitle">
          نقش فعلی شما: <strong>{{ adminStore.roleLabel(adminStore.admin?.role) }}</strong>
        </p>
      </div>
      <div class="page-actions">
        <button v-if="adminStore.hasPermission('system.backup')" type="button" class="btn btn-accent" @click="downloadBackup">
          <Download :size="16" /> دانلود بکاپ کامل JSON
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
      <button v-if="adminStore.hasPermission('system.backup')" type="button" role="tab" class="seg-tab" :class="{ active: activeTab === 'logs' }" @click="activeTab = 'logs'">
        <History :size="15" /><span>گزارش وقایع (Audit)</span>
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
            <select v-model="editForm.role" class="select">
              <option v-for="r in roles" :key="r.key" :value="r.key">{{ r.label }}</option>
            </select>
          </div>
          <div class="field"><label>رمز عبور جدید (اختیاری)</label><input v-model="editForm.password" type="password" class="input" placeholder="خالی بگذارید اگر تغییر نمی‌کند" /></div>
          <div style="display: flex; flex-direction: column; justify-content: center; gap: 8px; font-size: 0.86rem">
            <label style="display: inline-flex; align-items: center; gap: 6px"><input v-model="editForm.is_active" type="checkbox" /> حساب فعال باشد</label>
            <label v-if="editForm.role !== 'superadmin'" style="display: inline-flex; align-items: center; gap: 6px"><input v-model="editForm.useCustomPerms" type="checkbox" /> مجوزهای سفارشی به جای پیش‌فرض نقش</label>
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
            <div v-if="newAdmin.useCustomPerms && newAdmin.role !== 'superadmin'" class="perm-box">
              <label v-for="perm in allPermissions" :key="perm.key" class="perm-check">
                <input v-model="newAdmin.custom_permissions" type="checkbox" :value="perm.key" />
                <span>{{ perm.label }}</span>
              </label>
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
                  <td><span class="badge badge-neutral">{{ adminStore.roleLabel(a.role) }}</span></td>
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
            <span v-for="p in r.permissions" :key="p" class="badge badge-blue" dir="ltr">
              {{ p === '*' ? 'ALL (*)' : p }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab 3: Audit Logs -->
    <div v-else-if="activeTab === 'logs' && adminStore.hasPermission('system.backup')" class="card">
      <div class="card-header">
        <h2 class="card-title"><History :size="17" /> گزارش وقایع مدیران (Audit Logs)</h2>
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
              <td><span class="badge badge-neutral" dir="ltr">{{ l.action }}</span></td>
              <td dir="ltr" class="tabular">{{ l.entity_type }} ({{ l.entity_id }})</td>
              <td dir="ltr" class="tabular">{{ l.created_at }}</td>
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
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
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
</style>
