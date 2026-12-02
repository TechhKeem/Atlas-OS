'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { MAX_UPLOAD_BYTES, MEDIA_BUCKET, isOwnedPath, mediaKind, type UploadMetadata } from '@/lib/media'

/** Record a file the browser has just uploaded to storage. */
export async function recordUpload(meta: UploadMetadata): Promise<{ id?: string; error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Not signed in' }

  const kind = mediaKind(meta.mimeType)
  if (!kind) return { error: `Unsupported file type ${meta.mimeType}` }
  if (!isOwnedPath(user.id, meta.path)) return { error: 'Invalid storage path' }
  if (!(meta.sizeBytes > 0 && meta.sizeBytes <= MAX_UPLOAD_BYTES)) return { error: 'Invalid file size' }

  const { data, error } = await supabase
    .from('media')
    .insert({
      kind,
      storage_path: meta.path,
      mime_type: meta.mimeType,
      size_bytes: meta.sizeBytes,
      width: meta.width ?? null,
      height: meta.height ?? null,
      duration_seconds: meta.durationSeconds ?? null,
    })
    .select('id')
    .single()

  if (error) return { error: error.message }
  revalidatePath('/media')
  return { id: data.id }
}

export async function deleteMedia(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data, error } = await supabase.from('media').select('storage_path').eq('id', id).single()
  if (error) return { error: error.message }

  const { error: storageError } = await supabase.storage.from(MEDIA_BUCKET).remove([data.storage_path])
  if (storageError) return { error: storageError.message }

  const { error: dbError } = await supabase.from('media').delete().eq('id', id)
  if (dbError) return { error: dbError.message }
  revalidatePath('/media')
  return {}
}
