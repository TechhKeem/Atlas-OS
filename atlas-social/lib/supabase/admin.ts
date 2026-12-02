import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { requireEnv } from '@/lib/env'

// Service-role client: bypasses RLS. Only for server code that must read
// encrypted tokens or act without a signed-in user (background jobs).
export function createAdminClient() {
  return createClient(requireEnv('NEXT_PUBLIC_SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
