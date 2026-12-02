// Media helpers shared by the browser uploader and the server action that records uploads.
// Files go straight from the browser to the private Supabase 'media' bucket under
// "<owner id>/<random id>.<ext>"; storage RLS only allows the owner's own folder.

export const MEDIA_BUCKET = 'media'

/** Hard ceiling for one upload. Supabase's free plan caps files at 50 MB; raise the
 *  bucket's limit in Supabase (Pro plan) before relying on larger videos. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
}

export const ACCEPTED_MIME_TYPES = Object.keys(EXTENSIONS)

export function mediaKind(mimeType: string): 'image' | 'video' | null {
  if (!(mimeType in EXTENSIONS)) return null
  return mimeType.startsWith('video/') ? 'video' : 'image'
}

export function buildStoragePath(ownerId: string, mimeType: string, id: string = crypto.randomUUID()): string {
  const ext = EXTENSIONS[mimeType]
  if (!ext) throw new Error(`Unsupported file type ${mimeType}`)
  return `${ownerId}/${id}.${ext}`
}

/** True when a storage path is inside the owner's folder and has no traversal tricks. */
export function isOwnedPath(ownerId: string, path: string): boolean {
  return /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{2,4}$/.test(path) && path.startsWith(`${ownerId}/`)
}

export interface UploadMetadata {
  path: string
  mimeType: string
  sizeBytes: number
  width?: number
  height?: number
  durationSeconds?: number
}
