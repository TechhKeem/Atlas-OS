'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ACCEPTED_MIME_TYPES, MAX_UPLOAD_BYTES, MEDIA_BUCKET, buildStoragePath, mediaKind } from '@/lib/media'
import { recordUpload } from '@/app/(dashboard)/media/actions'

/** Read width/height (and duration for video) in the browser, so no server-side probing is needed. */
function probe(file: File): Promise<{ width?: number; height?: number; durationSeconds?: number }> {
  const url = URL.createObjectURL(file)
  return new Promise((resolve) => {
    const done = (r: { width?: number; height?: number; durationSeconds?: number }) => {
      URL.revokeObjectURL(url)
      resolve(r)
    }
    if (file.type.startsWith('video/')) {
      const v = document.createElement('video')
      v.preload = 'metadata'
      v.onloadedmetadata = () => done({ width: v.videoWidth, height: v.videoHeight, durationSeconds: v.duration })
      v.onerror = () => done({})
      v.src = url
    } else {
      const img = new Image()
      img.onload = () => done({ width: img.naturalWidth, height: img.naturalHeight })
      img.onerror = () => done({})
      img.src = url
    }
  })
}

export function MediaUploader() {
  const router = useRouter()
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function upload(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setStatus('Your session expired. Sign in again.')
      setBusy(false)
      return
    }

    const failures: string[] = []
    for (const [i, file] of [...files].entries()) {
      setStatus(`Uploading ${i + 1} of ${files.length}: ${file.name}`)
      if (!mediaKind(file.type)) {
        failures.push(`${file.name}: unsupported type`)
        continue
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        failures.push(`${file.name}: too large`)
        continue
      }
      const dims = await probe(file)
      const path = buildStoragePath(user.id, file.type)
      const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: file.type })
      if (error) {
        failures.push(`${file.name}: ${error.message}`)
        continue
      }
      const res = await recordUpload({ path, mimeType: file.type, sizeBytes: file.size, ...dims })
      if (res.error) {
        await supabase.storage.from(MEDIA_BUCKET).remove([path])
        failures.push(`${file.name}: ${res.error}`)
      }
    }

    setStatus(failures.length ? `Some files failed. ${failures.join('; ')}` : 'Upload complete.')
    setBusy(false)
    router.refresh()
  }

  return (
    <div className="bg-white border border-dashed border-platinum rounded-lg p-6 text-center">
      <label className={`inline-block rounded px-4 py-2 text-sm font-medium text-white ${busy ? 'bg-charcoal/50' : 'bg-charcoal cursor-pointer hover:bg-charcoal/90'}`}>
        {busy ? 'Uploading…' : 'Upload images or videos'}
        <input
          type="file"
          multiple
          accept={ACCEPTED_MIME_TYPES.join(',')}
          disabled={busy}
          className="sr-only"
          onChange={(e) => {
            upload(e.target.files)
            e.target.value = ''
          }}
        />
      </label>
      <p className="text-xs text-charcoal/60 mt-2">JPEG, PNG, WebP, GIF, MP4, MOV or WebM</p>
      {status && <p className="text-sm mt-3" role="status">{status}</p>}
    </div>
  )
}
