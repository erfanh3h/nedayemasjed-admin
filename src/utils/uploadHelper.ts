import { AdminApi } from '../services/adminApi'

export const MEDIA_ARCHIVE_CATEGORIES = [
  { key: 'gallery', label: 'گالری تصاویر' },
  { key: 'speech', label: 'سخنرانی و صوت' },
  { key: 'quran', label: 'تلاوت و قرآنی' },
  { key: 'maddahi', label: 'مداحی و روضه' },
  { key: 'banner', label: 'بنر و پوستر' },
  { key: 'document', label: 'سند و جزوه' },
  { key: 'youth', label: 'نوجوانان' },
  { key: 'basij', label: 'بسیج' },
  { key: 'video_report', label: 'گزارش ویدئویی' },
  { key: 'general', label: 'عمومی' },
] as const

export interface FileArchiveMeta {
  addToArchive: boolean
  category: string
  title: string
}

const fileArchiveMetaMap = new WeakMap<File, FileArchiveMeta>()

export function setFileArchiveMeta(file: File | null | undefined, meta: FileArchiveMeta | null): void {
  if (!file) return
  if (!meta) {
    fileArchiveMetaMap.delete(file)
  } else {
    fileArchiveMetaMap.set(file, { ...meta })
  }
}

export function getFileArchiveMeta(file: File | null | undefined): FileArchiveMeta | undefined {
  return file ? fileArchiveMetaMap.get(file) : undefined
}

export function suggestMediaCategory(formCategory: string, fileType?: string): string {
  const valid = new Set<string>(MEDIA_ARCHIVE_CATEGORIES.map((c) => c.key))
  if (valid.has(formCategory)) return formCategory
  if (fileType === 'audio') return 'speech'
  if (fileType === 'video') return 'video_report'
  if (fileType === 'document') return 'document'
  return 'gallery'
}

/** Upload a pending cover/image file if selected; otherwise return existing URL. */
export async function resolveCoverUpload(
  currentUrl: string,
  pendingFile: File | null,
  category: string,
  title = '',
): Promise<string> {
  if (!pendingFile) return currentUrl
  const archiveMeta = getFileArchiveMeta(pendingFile)
  const addToArchive = Boolean(archiveMeta?.addToArchive)
  const targetCat = addToArchive ? (archiveMeta?.category || suggestMediaCategory(category, 'image')) : category
  const targetTitle = addToArchive
    ? (archiveMeta?.title || title || pendingFile.name.replace(/\.[^/.]+$/, '')).trim()
    : (title || pendingFile.name).trim()
  const media = await AdminApi.uploadCoverImage(pendingFile, targetCat, targetTitle, addToArchive)
  return media.url
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
