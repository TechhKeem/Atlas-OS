'use client'

import { useTransition } from 'react'
import { deleteMedia } from '@/app/(dashboard)/media/actions'

export function DeleteMediaButton({ id }: { id: string }) {
  const [pending, start] = useTransition()
  return (
    <button
      disabled={pending}
      className="text-red-600 hover:underline disabled:opacity-50"
      onClick={() => {
        if (!confirm('Delete this file?')) return
        start(async () => {
          const res = await deleteMedia(id)
          if (res.error) alert(res.error)
        })
      }}
    >
      {pending ? '…' : 'Delete'}
    </button>
  )
}
