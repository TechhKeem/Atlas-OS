import { createClient } from '@/lib/supabase/server'
import { MEDIA_BUCKET } from '@/lib/media'
import { MediaUploader } from '@/components/MediaUploader'
import { DeleteMediaButton } from '@/components/DeleteMediaButton'

export const dynamic = 'force-dynamic'

const fmtSize = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`)

export default async function MediaPage() {
  const supabase = await createClient()
  const { data: items, error } = await supabase
    .from('media')
    .select('id, kind, storage_path, mime_type, size_bytes, width, height, duration_seconds, created_at')
    .order('created_at', { ascending: false })

  // Private bucket: previews use short-lived signed URLs.
  const paths = (items ?? []).map((m) => m.storage_path)
  const { data: signed } = paths.length
    ? await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, 60 * 60)
    : { data: [] }
  const urlFor = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]))

  return (
    <div>
      <h1 className="text-xl font-semibold">Media</h1>
      <p className="text-sm text-charcoal/70 mt-1">Upload once, reuse in any post.</p>
      <div className="mt-6">
        <MediaUploader />
      </div>
      {error && <p className="mt-4 text-sm text-red-600">Couldn&apos;t load media: {error.message}</p>}

      {items && items.length === 0 && <p className="mt-6 text-sm text-charcoal/60">No media yet.</p>}
      <ul className="mt-6 grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {(items ?? []).map((m) => {
          const url = urlFor.get(m.storage_path)
          return (
            <li key={m.id} className="bg-white border border-platinum rounded-lg overflow-hidden">
              <div className="aspect-square bg-softwhite flex items-center justify-center">
                {url && m.kind === 'image' && <img src={url} alt="" className="w-full h-full object-cover" />}
                {url && m.kind === 'video' && <video src={url} className="w-full h-full object-cover" muted preload="metadata" />}
              </div>
              <div className="p-2 text-xs text-charcoal/70 flex items-start justify-between gap-2">
                <div>
                  <div>
                    {m.width && m.height ? `${m.width}×${m.height}` : m.mime_type}
                    {m.duration_seconds ? ` · ${Math.round(Number(m.duration_seconds))}s` : ''}
                  </div>
                  <div>{fmtSize(m.size_bytes)}</div>
                </div>
                <DeleteMediaButton id={m.id} />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
