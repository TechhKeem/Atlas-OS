import { createClient } from '@/lib/supabase/server'
import { PLATFORMS, PLATFORM_META, hasAdapter } from '@/lib/platforms'

export const dynamic = 'force-dynamic'

export default async function AccountsPage() {
  const supabase = await createClient()
  const { data: accounts, error } = await supabase
    .from('social_accounts')
    .select('id, platform, display_name, status, last_error, token_expires_at')
    .order('connected_at')

  return (
    <div>
      <h1 className="text-xl font-semibold">Accounts</h1>
      <p className="text-sm text-charcoal/70 mt-1">Connect each platform once; posts go to the accounts you pick in the composer.</p>
      {error && <p className="mt-4 text-sm text-red-600">Couldn&apos;t load accounts: {error.message}</p>}

      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {PLATFORMS.map((p) => {
          const meta = PLATFORM_META[p]
          const connected = (accounts ?? []).filter((a) => a.platform === p)
          return (
            <li key={p} className="bg-white border border-platinum rounded-lg p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: meta.color }} />
                  <span className="font-medium">{meta.label}</span>
                </div>
                {hasAdapter(p) ? (
                  <a href={`/api/oauth/${p}/start`} className="text-sm bg-charcoal text-white rounded px-3 py-1.5">
                    Connect
                  </a>
                ) : (
                  <span className="text-xs text-charcoal/60">Connector coming in Phase 2</span>
                )}
              </div>
              <p className="text-xs text-charcoal/60 mt-2">{meta.connection}</p>
              {connected.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {connected.map((a) => (
                    <li key={a.id} className="text-sm flex justify-between">
                      <span>{a.display_name}</span>
                      <span className={a.status === 'active' ? 'text-sage' : 'text-red-600'}>{a.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
