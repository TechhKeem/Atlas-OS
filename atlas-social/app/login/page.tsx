import { sendMagicLink } from './actions'

const ERRORS: Record<string, string> = {
  'not-owner': 'That account is not allowed to use this dashboard.',
  'link-expired': 'That sign-in link has expired or was already used. Request a new one.',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>
}) {
  const { sent, error } = await searchParams

  return (
    <main className="min-h-screen flex items-center justify-center bg-softwhite px-4">
      <div className="w-full max-w-sm bg-white border border-platinum rounded-lg p-6">
        <h1 className="text-lg font-semibold text-charcoal">Atlas Social</h1>
        <p className="text-sm text-charcoal/70 mt-1">Sign in with your owner email.</p>

        {sent ? (
          <p className="mt-6 text-sm text-charcoal">Check your inbox for a sign-in link.</p>
        ) : (
          <form action={sendMagicLink} className="mt-6 space-y-3">
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="w-full border border-platinum rounded px-3 py-2 text-sm focus:outline-none focus:border-sage"
            />
            <button className="w-full bg-charcoal text-white rounded py-2 text-sm font-medium hover:bg-charcoal/90">
              Email me a sign-in link
            </button>
          </form>
        )}

        {error && <p className="mt-4 text-sm text-red-600">{ERRORS[error] ?? error}</p>}
      </div>
    </main>
  )
}
