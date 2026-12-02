import type { Platform, PlatformAdapter } from './types'

export * from './types'

export interface PlatformMeta {
  label: string
  /** Brand colour for chips and calendar entries. */
  color: string
  /** How this platform connects today (shown on the Accounts page). */
  connection: string
}

export const PLATFORM_META: Record<Platform, PlatformMeta> = {
  instagram: { label: 'Instagram', color: '#E1306C', connection: 'Meta Graph API. Needs an Instagram Business or Creator account linked to a Facebook Page.' },
  facebook: { label: 'Facebook', color: '#1877F2', connection: 'Meta Graph API, posting to your Facebook Page.' },
  tiktok: { label: 'TikTok', color: '#000000', connection: 'TikTok Content Posting API. Posts are private until TikTok audits the app.' },
  youtube: { label: 'YouTube', color: '#FF0000', connection: 'YouTube Data API. About 6 uploads a day on the default quota.' },
  linkedin: { label: 'LinkedIn', color: '#0A66C2', connection: 'Share on LinkedIn (personal profile). Company pages need extra approval.' },
  x: { label: 'X', color: '#14171A', connection: 'X API. Posting requires a paid API plan, or an aggregator.' },
}

// Adapters are registered here as each one is built (Phase 2).
// To move a platform to an aggregator, register the aggregator adapter instead.
const ADAPTERS: Partial<Record<Platform, PlatformAdapter>> = {}

export function getAdapter(platform: Platform): PlatformAdapter {
  const adapter = ADAPTERS[platform]
  if (!adapter) throw new Error(`No adapter registered for ${platform} yet`)
  return adapter
}

export const hasAdapter = (platform: Platform) => platform in ADAPTERS
