export type AdminRole =
  | 'superadmin'
  | 'site_manager'
  | 'editor'
  | 'accountant'
  | 'moderator'
  | 'basij_manager'
  | 'youth_manager'
  | 'cashier'
  | 'news_editor'
  | 'events_coordinator'
  | 'auditor'

export interface AdminUser {
  id: string
  username: string
  full_name: string
  role: AdminRole
  permissions: string[]
  custom_permissions?: string[] | null
  is_active: boolean
  created_at: string
  last_login_at: string | null
}

export interface RoleDefinition {
  key: AdminRole
  label: string
  description: string
  permissions: string[]
}

export interface PermissionMeta {
  key: string
  label: string
  group: string
}

export interface NavLinkItem {
  id: string
  label: string
  path: string
  visible: boolean
  open_new_tab: boolean
  order: number
}

export interface HomeSectionItem {
  id: string
  type: string
  title: string
  subtitle: string
  enabled: boolean
  order: number
  limit: number
}

export interface CampaignCategoryItem {
  id: string
  label: string
  order: number
}

export interface HeaderHighlightItem {
  id: string
  title: string
  url: string
  badge: string
  enabled: boolean
}

export interface SiteSettings {
  site_name: string
  site_subtitle: string
  seo_description: string
  logo_url: string
  favicon_url: string
  theme: {
    primary_color: string
    accent_color: string
    default_mode: 'light' | 'dark'
    hero_title: string
    hero_subtitle: string
    hero_image_url: string
    hero_cta_text: string
    hero_cta_link: string
    secondary_cta_text: string
    secondary_cta_link: string
    announcement_enabled: boolean
    announcement_text: string
    announcement_link: string
  }
  contact: {
    address: string
    phone: string
    mobile: string
    email: string
    eitaa_id: string
    eitaa_channel_url: string
    footer_text: string
  }
  prayer_times: {
    city: string
    fajr: string
    sunrise: string
    dhuhr: string
    asr: string
    maghrib: string
    isha: string
    note: string
  }
  features: {
    allow_guest_donations: boolean
    allow_guest_event_registration: boolean
    allow_guest_submissions: boolean
    enable_user_registration: boolean
    enable_otp_login: boolean
    enable_direct_gateway: boolean
    direct_gateway_note: string
    active_payment_gateway: 'sandbox' | 'zarinpal' | 'zibal'
    zarinpal_merchant_id: string
    zibal_merchant_id: string
    enable_card_transfer: boolean
    card_number: string
    card_holder_name: string
    sms_provider: 'sandbox' | 'ippanel' | 'kavenegar' | 'smsir'
    sms_api_key: string
    sms_pattern_code: string
    sms_originator: string
    zikr_enabled: boolean
    zikr_title: string
    zikr_phrase: string
    zikr_goal: number
    quran_enabled: boolean
    quran_translation: 'fa.makarem'
    quran_default_surah: number
    quran_show_audio: boolean
    youth_enabled: boolean
    youth_title: string
    youth_subtitle: string
    youth_age_range: string
    basij_enabled: boolean
    basij_title: string
    basij_subtitle: string
  }
  navigation_links: NavLinkItem[]
  home_sections: HomeSectionItem[]
  campaign_categories: CampaignCategoryItem[]
  header_highlights: HeaderHighlightItem[]
  youth_join_fields: CustomFieldSchema[]
  basij_join_fields: CustomFieldSchema[]
  custom_css: string
}

export interface CustomFieldSchema {
  name: string
  label: string
  field_type: 'text' | 'number' | 'date' | 'date_range' | 'select' | 'checkbox' | 'textarea' | 'file' | 'image'
  required: boolean
  options: string[]
  placeholder: string
}

export type EventCategory = string
export type EventType = 'registration' | 'poll'

export interface PollOptionSchema {
  id?: string
  text: string
}

export interface PollOptionResult {
  id: string
  text: string
  votes_count: number | null
  percentage: number | null
}

export interface PollVoteItem {
  id: string
  event_id: string
  event_title: string
  actor_type: 'user' | 'guest'
  user_id?: string | null
  voter_name: string
  voter_mobile: string
  option_ids: string[]
  created_at: string
}

export interface EventItem {
  id: string
  title: string
  slug: string
  summary: string
  description: string
  event_type?: EventType
  category: EventCategory
  location: string
  start_at: string
  end_at: string
  registration_deadline?: string
  is_registration_expired?: boolean
  capacity: number
  registered_count: number
  requires_auth: boolean
  is_paid: boolean
  price_toman: number
  action_label: string
  cover_image_url: string
  tags?: string[]
  custom_fields: CustomFieldSchema[]
  poll_question?: string
  poll_options?: PollOptionSchema[]
  poll_allow_multiple?: boolean
  poll_show_results?: boolean
  poll_total_votes?: number
  poll_results?: PollOptionResult[]
  status: 'published' | 'draft' | 'closed'
  is_featured: boolean
  show_in_header?: boolean
  created_at: string
}

export interface EventRegistrationItem {
  id: string
  tracking_code: string
  event_id: string
  event_title: string
  actor_type: 'user' | 'guest'
  full_name: string
  mobile: string
  note: string
  answers: Record<string, unknown>
  status: 'confirmed' | 'pending_payment' | 'cancelled' | 'checked_in'
  created_at: string
}

export interface PostAttachment {
  id: string
  url: string
  title: string
  original_filename: string
  file_type: 'image' | 'audio' | 'video' | 'document' | 'file'
  mime_type: string
  size_bytes: number
  caption?: string
}

export type PostCategory = string

export interface PostItem {
  id: string
  title: string
  slug: string
  summary: string
  content: string
  category: PostCategory
  cover_image_url: string
  attachments?: PostAttachment[]
  tags: string[]
  eitaa_message_url: string
  is_pinned: boolean
  is_published: boolean
  show_in_header?: boolean
  views_count: number
  created_at: string
}

export interface CampaignItem {
  id: string
  title: string
  slug: string
  description: string
  category: string
  cover_image_url: string
  goal_amount_toman: number
  is_unlimited?: boolean
  collected_amount_toman: number
  reserved_amount_toman?: number
  remaining_amount_toman?: number | null
  is_completed?: boolean
  preset_amounts: number[]
  allow_guest: boolean
  is_active: boolean
  is_featured: boolean
  show_in_header?: boolean
  tags?: string[]
}

export interface PaymentItem {
  id: string
  tracking_code: string
  ref_id: string | null
  gateway: string
  payment_method?: string
  purpose: string
  target_title: string
  amount_toman: number
  original_amount_toman?: number
  edited_by_admin?: string
  actor_type: 'user' | 'guest'
  full_name: string
  mobile: string
  receipt_image_url?: string
  receipt_analysis?: {
    risk_score: number
    auto_approved: boolean
    warnings: string[]
  }
  verification_mode?: string
  admin_note?: string
  status: 'pending' | 'pending_review' | 'paid' | 'failed'
  created_at: string
}

export interface FaqItem {
  id: string
  question: string
  answer: string
  category: string
  tags?: string[]
  asked_by: string
  mobile?: string
  show_asker_name?: boolean
  is_published: boolean
  is_featured: boolean
  created_at: string
}

export interface MosqueFigureItem {
  id: string
  full_name: string
  role_title: string
  bio: string
  photo_url: string
  phone: string
  mobile: string
  eitaa_id: string
  office_hours: string
  is_active: boolean
  show_on_home: boolean
  order: number
}

export interface YouthProgramItem {
  id: string
  title: string
  category: string
  description: string
  event_date?: string
  schedule: string
  mentor_name: string
  badge: string
  cover_image_url: string
  action_label: string
  action_url: string
  linked_event_slug?: string
  tags?: string[]
  is_active: boolean
  order: number
}

export interface BasijProgramItem {
  id: string
  title: string
  category: string
  description: string
  event_date?: string
  schedule: string
  coordinator_name: string
  badge: string
  cover_image_url: string
  action_label: string
  action_url: string
  linked_event_slug?: string
  tags?: string[]
  is_active: boolean
  order: number
}

export interface ProgramEnrollmentItem {
  id: string
  tracking_code: string
  kind: 'youth' | 'basij'
  program_id: string
  program_title: string
  actor_type: 'user' | 'guest'
  full_name: string
  mobile: string
  note: string
  created_at: string
}

export interface HadithItem {
  id: string
  text_ar: string
  text_fa: string
  source: string
  tags?: string[]
  is_active: boolean
  is_pinned_today?: boolean
}

export interface DevotionalTextItem {
  id: string
  collection: 'nahj' | 'sahifa' | 'mafatih'
  category: string
  title: string
  text_ar: string
  text_fa: string
  source: string
  tags?: string[]
  order: number
  is_active: boolean
}

export interface MediaItem {
  id: string
  title: string
  original_filename: string
  url: string
  media_type: 'image' | 'audio' | 'video' | 'document' | 'file'
  category: 'general' | 'speech' | 'gallery' | 'banner' | 'document' | string
  description: string
  tags?: string[]
  mime_type?: string
  size_bytes: number
  original_size_bytes?: number
  compressed?: boolean
  compression_note?: string
  is_public_gallery: boolean
  created_at: string
}

export interface TagSummaryItem {
  tag: string
  count: number
  sections?: Record<string, number>
}

export interface SubmissionItem {
  id: string
  tracking_code: string
  type: string
  subject: string
  message: string
  actor_type: 'user' | 'guest'
  full_name: string
  mobile: string
  status: 'new' | 'in_progress' | 'resolved'
  admin_note: string
  created_at: string
}

export interface PublicUserItem {
  id: string
  full_name: string
  mobile: string
  email: string | null
  is_youth_member?: boolean
  is_basij_member?: boolean
  youth_track?: string | null
  basij_unit?: string | null
  youth_form_answers?: Record<string, unknown>
  basij_form_answers?: Record<string, unknown>
  is_active: boolean
  created_at: string
}

export interface ReportsOverview {
  kpis: {
    total_revenue_toman: number
    total_donations_toman: number
    total_event_revenue_toman: number
    paid_transactions_count: number
    pending_transactions_count: number
    users_count: number
    posts_count: number
    events_count: number
    confirmed_registrations_count: number
    media_count: number
    new_submissions_count: number
  }
  actor_breakdown: {
    payments: { user: number; guest: number }
    registrations: { user: number; guest: number }
  }
  daily_revenue: Array<{ date: string; amount_toman: number; count: number }>
  campaigns: Array<{
    id: string
    title: string
    goal_amount_toman: number
  is_unlimited?: boolean
    collected_amount_toman: number
    progress_percent: number
    is_active: boolean
  }>
  events: Array<{
    id: string
    title: string
    registered_count: number
    capacity: number
    requires_auth: boolean
    status: string
  }>
}

export interface AuditLogItem {
  id: string
  admin_username: string
  action: string
  entity_type: string
  entity_id: string
  created_at: string
}

export interface BackupSnapshotItem {
  filename: string
  format: 'json' | 'zip'
  size_bytes: number
  created_at: string
  total_records?: number
  collections_count?: number
}

export interface BackupRestoreResult {
  restored_collections: number
  restored_records: number
  restored_media_files?: number
  mode: 'replace' | 'merge'
}

export interface PublicTransparencyReport {
  summary: {
    total_paid_toman: number
    donations_total_toman: number
    events_total_toman: number
    total_transactions_count: number
    donations_count: number
    events_count: number
    average_amount_toman: number
    active_campaigns_count: number
    total_campaigns_goal_toman: number
    total_campaigns_collected_toman: number
    overall_goal_percent: number
  }
  monthly_trend: Array<{
    month: string
    donations_toman: number
    events_toman: number
    total_toman: number
    count: number
  }>
  by_method: Array<{
    method: 'gateway' | 'card_transfer' | 'cash'
    label: string
    amount_toman: number
  original_amount_toman?: number
  edited_by_admin?: string
    count: number
    share_percent: number
  }>
  by_purpose: Array<{
    purpose: 'donation' | 'event'
    label: string
    amount_toman: number
  original_amount_toman?: number
  edited_by_admin?: string
    count: number
    share_percent: number
  }>
  amount_distribution: Array<{
    key: string
    label: string
    count: number
    total_toman: number
    share_percent: number
  }>
  campaigns: Array<{
    id: string
    slug: string
    title: string
    category: string
    goal_amount_toman: number
  is_unlimited?: boolean
    collected_amount_toman: number
    progress_percent: number
    contributions_count: number
    is_active: boolean
  }>
  privacy_policy: string
  updated_at: string
}

export interface CategoryItem {
  id: string
  scope: 'news' | 'events' | 'charity'
  key: string
  label: string
  is_builtin?: boolean
  order?: number
}
