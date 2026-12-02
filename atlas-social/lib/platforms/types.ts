// Shared types for every platform adapter (direct API or aggregator).

export const PLATFORMS = ['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin', 'x'] as const
export type Platform = (typeof PLATFORMS)[number]

// What kind of post is being made on a platform.
export const FORMATS = {
  instagram: ['feed', 'reel', 'story'],
  facebook: ['feed', 'reel'],
  tiktok: ['video', 'photo'],
  youtube: ['short'],
  linkedin: ['post'],
  x: ['post'],
} as const satisfies Record<Platform, readonly string[]>

export type Format<P extends Platform = Platform> = (typeof FORMATS)[P][number]

export interface MediaInfo {
  id?: string
  kind: 'image' | 'video'
  mimeType: string
  sizeBytes: number
  width?: number
  height?: number
  durationSeconds?: number
  /** Signed URL the platform (or aggregator) downloads the file from. */
  url?: string
}

/** The post as one platform will receive it. */
export interface TargetContent {
  platform: Platform
  format: string
  caption: string
  /** YouTube title, TikTok photo title. */
  title?: string
  media: MediaInfo[]
  settings?: Record<string, unknown>
}

export interface StoredAccount {
  id: string
  platform: Platform
  externalId: string
  displayName: string
  accessToken: string
  refreshToken?: string
  tokenExpiresAt?: Date
}

export interface ConnectedAccount {
  externalId: string
  displayName: string
  avatarUrl?: string
  scopes: string[]
  accessToken: string
  refreshToken?: string
  tokenExpiresAt?: Date
}

export interface PublishResult {
  externalPostId: string
  permalink?: string
}

export interface PostMetrics {
  impressions?: number
  reach?: number
  views?: number
  likes?: number
  comments?: number
  shares?: number
  saves?: number
  raw?: unknown
}

/** Thrown by adapters. `retryable` tells the scheduler whether to try again. */
export class PlatformError extends Error {
  constructor(
    message: string,
    public readonly retryable: boolean,
    public readonly code?: string,
  ) {
    super(message)
    this.name = 'PlatformError'
  }
}

/**
 * Every platform implements this. Switching a platform between its direct API
 * and an aggregator means swapping the adapter registered in lib/platforms/index.ts.
 */
export interface PlatformAdapter {
  platform: Platform
  /** URL to send the owner to so they can approve access. */
  authorizeUrl(state: string, redirectUri: string): string
  /** Exchange the OAuth code for tokens. One login can yield several accounts (e.g. Facebook Pages). */
  connect(code: string, redirectUri: string): Promise<ConnectedAccount[]>
  /** Return fresh tokens, or null if this platform's tokens don't need refreshing. */
  refresh(account: StoredAccount): Promise<Pick<ConnectedAccount, 'accessToken' | 'refreshToken' | 'tokenExpiresAt'> | null>
  publish(account: StoredAccount, content: TargetContent): Promise<PublishResult>
  fetchMetrics(account: StoredAccount, externalPostId: string): Promise<PostMetrics>
}
