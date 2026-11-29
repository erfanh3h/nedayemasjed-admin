import { AdminApi } from '../services/adminApi'

/** Upload a pending cover/image file if selected; otherwise return existing URL. */
export async function resolveCoverUpload(
  currentUrl: string,
  pendingFile: File | null,
  category: string,
  title = '',
): Promise<string> {
  if (!pendingFile) return currentUrl
  const media = await AdminApi.uploadCoverImage(pendingFile, category, title || pendingFile.name)
  return media.url
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
