// Reads a required server-side environment variable, failing loudly if missing.
export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name} (see .env.example)`)
  return value
}

export function isOwnerEmail(email: string | null | undefined): boolean {
  const owner = process.env.OWNER_EMAIL
  if (!owner || !email) return false
  return owner.trim().toLowerCase() === email.trim().toLowerCase()
}
