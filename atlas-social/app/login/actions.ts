'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isOwnerEmail, requireEnv } from '@/lib/env'

export async function sendMagicLink(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim()

  // Only the owner gets a link. Everyone else sees the same "check your inbox"
  // message so the form doesn't reveal which address is the owner's.
  if (isOwnerEmail(email)) {
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${requireEnv('APP_URL')}/auth/callback`, shouldCreateUser: true },
    })
    if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  redirect('/login?sent=1')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
