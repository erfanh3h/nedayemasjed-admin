import type {
  AdminUser,
  AuditLogItem,
  BackupRestoreResult,
  BackupSnapshotItem,
  BasijProgramItem,
  CampaignItem,
  CategoryItem,
  DevotionalTextItem,
  EventItem,
  EventRegistrationItem,
  PollVoteItem,
  FaqItem,
  HadithItem,
  MediaItem,
  MosqueFigureItem,
  PaymentItem,
  PermissionMeta,
  PostItem,
  ProgramEnrollmentItem,
  PublicUserItem,
  PublicTransparencyReport,
  ReportsOverview,
  RoleDefinition,
  SiteSettings,
  SubmissionItem,
  TagSummaryItem,
  YouthProgramItem,
} from '../types'

const TOKEN_KEY = 'nedayemasjed_admin_token'
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

export class AdminApi {
  static getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY)
  }

  static setToken(token: string | null): void {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
  }

  private static async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const isFormData = options.body instanceof FormData
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers as Record<string, string>),
    }
    const token = this.getToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const msg = typeof data?.detail === 'string' ? data.detail : 'خطا در اجرای عملیات'
      throw new Error(msg)
    }
    return data as T
  }

  static login(username: string, password: string): Promise<{ access_token: string; admin: AdminUser }> {
    return this.request('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
  }

  static me(): Promise<{ admin: AdminUser }> {
    return this.request('/api/admin/auth/me')
  }

  static changePassword(current_password: string, new_password: string): Promise<{ updated: boolean }> {
    return this.request('/api/admin/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    })
  }

  // Settings
  static getSettings(): Promise<SiteSettings> {
    return this.request('/api/admin/settings')
  }

  static updateSettings(payload: Partial<SiteSettings>): Promise<SiteSettings> {
    return this.request('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  }

  // Reports
  static getTransparencyPreview(params?: { purpose?: string; from_date?: string; to_date?: string }): Promise<PublicTransparencyReport> {
    const qs = new URLSearchParams()
    if (params?.purpose) qs.set('purpose', params.purpose)
    if (params?.from_date) qs.set('from_date', params.from_date)
    if (params?.to_date) qs.set('to_date', params.to_date)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return this.request(`/api/admin/reports/transparency${suffix}`)
  }

  static getReportsOverview(): Promise<ReportsOverview> {
    return this.request('/api/admin/reports/overview')
  }

  static async downloadAuthenticatedFile(path: string, filename: string): Promise<void> {
    const token = this.getToken()
    const res = await fetch(`${API_BASE}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) throw new Error('خطا در دانلود فایل')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }


  // Dynamic Categories (news, events, charity) & Tags
  static getTags(): Promise<{ items: TagSummaryItem[] }> {
    return this.request('/api/admin/tags')
  }
  static getCategories(scope?: 'news' | 'events' | 'charity'): Promise<{ items?: CategoryItem[]; news?: CategoryItem[]; events?: CategoryItem[]; charity?: CategoryItem[] }> {
    const suffix = scope ? `?scope=${encodeURIComponent(scope)}` : ''
    return this.request(`/api/admin/categories${suffix}`)
  }
  static createCategory(body: { scope: 'news' | 'events' | 'charity'; label: string; key?: string }): Promise<CategoryItem> {
    return this.request('/api/admin/categories', { method: 'POST', body: JSON.stringify(body) })
  }
  static deleteCategory(id: string): Promise<{ deleted: boolean }> {
    return this.request(`/api/admin/categories/${id}`, { method: 'DELETE' })
  }

  // Posts
  static getPosts(params: { q?: string; category?: string; from_date?: string; to_date?: string } = {}): Promise<{ items: PostItem[] }> {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.category) qs.set('category', params.category)
    if (params.from_date) qs.set('from_date', params.from_date)
    if (params.to_date) qs.set('to_date', params.to_date)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return this.request(`/api/admin/posts${suffix}`)
  }
  static createPost(body: Partial<PostItem>): Promise<PostItem> {
    return this.request('/api/admin/posts', { method: 'POST', body: JSON.stringify(body) })
  }
  static updatePost(id: string, body: Partial<PostItem>): Promise<PostItem> {
    return this.request(`/api/admin/posts/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  }
  static deletePost(id: string): Promise<void> {
    return this.request(`/api/admin/posts/${id}`, { method: 'DELETE' })
  }

  // Events
  static getEvents(params: { from_date?: string; to_date?: string } = {}): Promise<{ items: EventItem[] }> {
    const qs = new URLSearchParams()
    if (params.from_date) qs.set('from_date', params.from_date)
    if (params.to_date) qs.set('to_date', params.to_date)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return this.request(`/api/admin/events${suffix}`)
  }
  static createEvent(body: Partial<EventItem>): Promise<EventItem> {
    return this.request('/api/admin/events', { method: 'POST', body: JSON.stringify(body) })
  }
  static updateEvent(id: string, body: Partial<EventItem>): Promise<EventItem> {
    return this.request(`/api/admin/events/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  }
  static deleteEvent(id: string): Promise<void> {
    return this.request(`/api/admin/events/${id}`, { method: 'DELETE' })
  }
  static getEventRegistrations(eventId: string): Promise<{ items: EventRegistrationItem[] }> {
    return this.request(`/api/admin/events/${eventId}/registrations`)
  }
  static getEventPollVotes(eventId: string): Promise<{ event: EventItem; items: PollVoteItem[] }> {
    return this.request(`/api/admin/events/${eventId}/poll-votes`)
  }
  static updateRegistrationStatus(regId: string, status: EventRegistrationItem['status']): Promise<EventRegistrationItem> {
    return this.request(`/api/admin/registrations/${regId}`, { method: 'PATCH', body: JSON.stringify({ status }) })
  }

  // Campaigns & Payments
  static getCampaigns(): Promise<{ items: CampaignItem[] }> {
    return this.request('/api/admin/campaigns')
  }
  static createCampaign(body: Partial<CampaignItem>): Promise<CampaignItem> {
    return this.request('/api/admin/campaigns', { method: 'POST', body: JSON.stringify(body) })
  }
  static updateCampaign(id: string, body: Partial<CampaignItem>): Promise<CampaignItem> {
    return this.request(`/api/admin/campaigns/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  }
  static deleteCampaign(id: string): Promise<void> {
    return this.request(`/api/admin/campaigns/${id}`, { method: 'DELETE' })
  }
  static getPayments(params: { status?: string; actor_type?: string; q?: string; from_date?: string; to_date?: string } = {}): Promise<{ items: PaymentItem[] }> {
    const qs = new URLSearchParams()
    if (params.status) qs.set('status', params.status)
    if (params.actor_type) qs.set('actor_type', params.actor_type)
    if (params.q) qs.set('q', params.q)
    if (params.from_date) qs.set('from_date', params.from_date)
    if (params.to_date) qs.set('to_date', params.to_date)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return this.request(`/api/admin/payments${suffix}`)
  }
  static editCardPayment(
    id: string,
    body: { amount_toman?: number; status?: 'paid' | 'pending_review' | 'failed'; admin_note?: string; ref_id?: string },
  ): Promise<PaymentItem> {
    return this.request(`/api/admin/payments/${id}/card-edit`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    })
  }

  static reviewCardPayment(id: string, decision: 'approve' | 'reject', admin_note = ''): Promise<PaymentItem> {
    return this.request(`/api/admin/payments/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, admin_note }),
    })
  }
  static recordCashPayment(body: {
    purpose?: 'donation' | 'event'
    target_id: string
    amount_toman: number
    donor_name?: string
    donor_mobile?: string
    receipt_number?: string
    description?: string
    is_anonymous_public?: boolean
    payment_date?: string
  }): Promise<PaymentItem> {
    return this.request('/api/admin/payments/cash', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }

  // Media
  static getMedia(): Promise<{ items: MediaItem[] }> {
    return this.request('/api/admin/media')
  }
  static uploadMedia(formData: FormData): Promise<MediaItem> {
    return this.request('/api/admin/media/upload', { method: 'POST', body: formData })
  }

  static uploadCoverImage(file: File, category = 'covers', title = '', isPublicGallery = false): Promise<MediaItem> {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('category', category)
    if (title) fd.append('title', title)
    fd.append('is_public_gallery', String(isPublicGallery))
    return this.request('/api/admin/upload-cover', { method: 'POST', body: fd })
  }
  static updateMedia(
    id: string,
    body: { title?: string; category?: string; description?: string; is_public_gallery?: boolean; tags?: string[] },
  ): Promise<MediaItem> {
    return this.request(`/api/admin/media/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  }

  static uploadFile(file: File, category = 'attachments', title = '', isPublicGallery = false): Promise<MediaItem> {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('category', category)
    if (title) fd.append('title', title)
    fd.append('is_public_gallery', String(isPublicGallery))
    return this.request('/api/admin/upload-file', { method: 'POST', body: fd })
  }
  static deleteMedia(id: string): Promise<void> {
    return this.request(`/api/admin/media/${id}`, { method: 'DELETE' })
  }

  // Users, Submissions, Admins, Audit
  static getUsers(affiliation?: string): Promise<{ items: PublicUserItem[] }> {
    const suffix = affiliation ? `?affiliation=${encodeURIComponent(affiliation)}` : ''
    return this.request(`/api/admin/users${suffix}`)
  }
  static toggleUserActive(id: string): Promise<{ id: string; is_active: boolean }> {
    return this.request(`/api/admin/users/${id}/toggle-active`, { method: 'PATCH' })
  }
  static sendUserMessage(body: { user_id: string; subject: string; message: string }): Promise<{ sent_count: number }> {
    return this.request('/api/admin/users/message', { method: 'POST', body: JSON.stringify(body) })
  }
  static updateUserAffiliation(
    id: string,
    body: { is_youth_member?: boolean; is_basij_member?: boolean; youth_track?: string; basij_unit?: string },
  ): Promise<PublicUserItem> {
    return this.request(`/api/admin/users/${id}/affiliation`, { method: 'PATCH', body: JSON.stringify(body) })
  }
  static getSubmissions(params: { status?: string; from_date?: string; to_date?: string } = {}): Promise<{ items: SubmissionItem[] }> {
    const qs = new URLSearchParams()
    if (params.status) qs.set('status', params.status)
    if (params.from_date) qs.set('from_date', params.from_date)
    if (params.to_date) qs.set('to_date', params.to_date)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return this.request(`/api/admin/submissions${suffix}`)
  }
  static updateSubmission(id: string, body: { status?: string; admin_note?: string }): Promise<SubmissionItem> {
    return this.request(`/api/admin/submissions/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
  }
  static getFaqs(): Promise<{ items: FaqItem[] }> {
    return this.request('/api/admin/faqs')
  }
  static createFaq(body: Partial<FaqItem>): Promise<FaqItem> {
    return this.request('/api/admin/faqs', { method: 'POST', body: JSON.stringify(body) })
  }
  static updateFaq(id: string, body: Partial<FaqItem>): Promise<FaqItem> {
    return this.request(`/api/admin/faqs/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  }
  static deleteFaq(id: string): Promise<void> {
    return this.request(`/api/admin/faqs/${id}`, { method: 'DELETE' })
  }
  // Figures, Youth Programs & Hadiths
  static getFigures(): Promise<{ items: MosqueFigureItem[] }> {
    return this.request('/api/admin/figures')
  }
  static createFigure(body: Partial<MosqueFigureItem>): Promise<MosqueFigureItem> {
    return this.request('/api/admin/figures', { method: 'POST', body: JSON.stringify(body) })
  }
  static updateFigure(id: string, body: Partial<MosqueFigureItem>): Promise<MosqueFigureItem> {
    return this.request(`/api/admin/figures/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  }
  static deleteFigure(id: string): Promise<void> {
    return this.request(`/api/admin/figures/${id}`, { method: 'DELETE' })
  }
  static getYouthPrograms(): Promise<{ items: YouthProgramItem[] }> {
    return this.request('/api/admin/youth')
  }
  static createYouthProgram(body: Partial<YouthProgramItem>): Promise<YouthProgramItem> {
    return this.request('/api/admin/youth', { method: 'POST', body: JSON.stringify(body) })
  }
  static updateYouthProgram(id: string, body: Partial<YouthProgramItem>): Promise<YouthProgramItem> {
    return this.request(`/api/admin/youth/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  }
  static deleteYouthProgram(id: string): Promise<void> {
    return this.request(`/api/admin/youth/${id}`, { method: 'DELETE' })
  }
  static getBasijPrograms(): Promise<{ items: BasijProgramItem[] }> {
    return this.request('/api/admin/basij')
  }
  static createBasijProgram(body: Partial<BasijProgramItem>): Promise<BasijProgramItem> {
    return this.request('/api/admin/basij', { method: 'POST', body: JSON.stringify(body) })
  }
  static updateBasijProgram(id: string, body: Partial<BasijProgramItem>): Promise<BasijProgramItem> {
    return this.request(`/api/admin/basij/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  }
  static deleteBasijProgram(id: string): Promise<void> {
    return this.request(`/api/admin/basij/${id}`, { method: 'DELETE' })
  }
  static getProgramEnrollments(kind?: string): Promise<{ items: ProgramEnrollmentItem[] }> {
    const suffix = kind ? `?kind=${encodeURIComponent(kind)}` : ''
    return this.request(`/api/admin/programs/enrollments${suffix}`)
  }
  static getHadiths(): Promise<{ items: HadithItem[] }> {
    return this.request('/api/admin/hadiths')
  }
  static createHadith(body: Partial<HadithItem>): Promise<HadithItem> {
    return this.request('/api/admin/hadiths', { method: 'POST', body: JSON.stringify(body) })
  }
  static deleteHadith(id: string): Promise<void> {
    return this.request(`/api/admin/hadiths/${id}`, { method: 'DELETE' })
  }
  static pinHadithToday(id: string): Promise<HadithItem> {
    return this.request(`/api/admin/hadiths/${id}/pin-today`, { method: 'POST' })
  }
  static getDevotionalTexts(): Promise<{ items: DevotionalTextItem[] }> {
    return this.request('/api/admin/devotional')
  }
  static createDevotionalText(body: Partial<DevotionalTextItem>): Promise<DevotionalTextItem> {
    return this.request('/api/admin/devotional', { method: 'POST', body: JSON.stringify(body) })
  }
  static deleteDevotionalText(id: string): Promise<void> {
    return this.request(`/api/admin/devotional/${id}`, { method: 'DELETE' })
  }
  static getRoles(): Promise<{ roles: RoleDefinition[]; permissions: PermissionMeta[] }> {
    return this.request('/api/admin/roles')
  }
  static getAdmins(): Promise<{ items: AdminUser[] }> {
    return this.request('/api/admin/admins')
  }
  static createAdmin(body: {
    username: string
    full_name: string
    password: string
    role: string
    custom_permissions?: string[] | null
  }): Promise<AdminUser> {
    return this.request('/api/admin/admins', { method: 'POST', body: JSON.stringify(body) })
  }
  static updateAdmin(
    id: string,
    body: {
      full_name?: string
      role?: string
      is_active?: boolean
      password?: string
      custom_permissions?: string[] | null
      reset_to_role_defaults?: boolean
    },
  ): Promise<AdminUser> {
    return this.request(`/api/admin/admins/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  }
  static getAuditLogs(params: { limit?: number; from_date?: string; to_date?: string } = {}): Promise<{ items: AuditLogItem[] }> {
    const qs = new URLSearchParams()
    if (params.limit) qs.set('limit', String(params.limit))
    if (params.from_date) qs.set('from_date', params.from_date)
    if (params.to_date) qs.set('to_date', params.to_date)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return this.request(`/api/admin/audit-logs${suffix}`)
  }

  // Backup & Restore
  static getBackups(): Promise<{ items: BackupSnapshotItem[] }> {
    return this.request('/api/admin/system/backups')
  }
  static createBackup(includeMedia = false): Promise<BackupSnapshotItem> {
    return this.request(`/api/admin/system/backups?include_media=${includeMedia}`, { method: 'POST' })
  }
  static restoreSavedBackup(filename: string, mode: 'replace' | 'merge' = 'replace'): Promise<BackupRestoreResult> {
    return this.request(`/api/admin/system/backups/${encodeURIComponent(filename)}/restore?mode=${mode}`, {
      method: 'POST',
    })
  }
  static restoreUploadedBackup(file: File, mode: 'replace' | 'merge' = 'replace'): Promise<BackupRestoreResult> {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('mode', mode)
    return this.request('/api/admin/system/backups/restore', { method: 'POST', body: fd })
  }
  static deleteBackup(filename: string): Promise<void> {
    return this.request(`/api/admin/system/backups/${encodeURIComponent(filename)}`, { method: 'DELETE' })
  }
}
