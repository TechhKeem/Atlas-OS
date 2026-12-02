import type { MediaInfo, Platform, TargetContent } from '@/lib/platforms/types'

// Per-platform publishing limits. These come from each platform's API
// documentation and change over time: when a platform rejects a post that
// passed validation, update the numbers here.
//
// Aspect ratio = width / height (1 = square, 0.5625 = 9:16, 1.91 = landscape).

interface ImageRules {
  maxBytes: number
  mimeTypes: string[]
  minAspect?: number
  maxAspect?: number
}

interface VideoRules {
  maxBytes: number
  mimeTypes: string[]
  minSeconds: number
  maxSeconds: number
  minAspect?: number
  maxAspect?: number
  /** Aspect ratio the platform prefers; anything else is a warning, not an error. */
  recommendedAspect?: number
}

export interface FormatRules {
  label: string
  captionMax: number
  /** 'x' uses X's weighted counting (URLs = 23, most non-Latin chars and emoji = 2). */
  captionCounting?: 'codepoints' | 'x'
  titleMax?: number
  titleRequired?: boolean
  hashtagsMax?: number
  mediaRequired: boolean
  maxItems: number
  /** Whether images and videos can be combined in one post. */
  allowMixed: boolean
  maxVideos?: number
  image?: ImageRules
  video?: VideoRules
}

const MB = 1024 * 1024
const GB = 1024 * MB

const VIDEO_MIME = ['video/mp4', 'video/quicktime']
const IMAGE_COMMON = ['image/jpeg', 'image/png', 'image/webp']

export const RULES: Record<Platform, Record<string, FormatRules>> = {
  instagram: {
    feed: {
      label: 'Instagram post / carousel',
      captionMax: 2200,
      hashtagsMax: 30,
      mediaRequired: true,
      maxItems: 10,
      allowMixed: true,
      image: { maxBytes: 8 * MB, mimeTypes: ['image/jpeg'], minAspect: 0.8, maxAspect: 1.91 },
      video: { maxBytes: 300 * MB, mimeTypes: VIDEO_MIME, minSeconds: 3, maxSeconds: 60, minAspect: 0.8, maxAspect: 1.91 },
    },
    reel: {
      label: 'Instagram Reel',
      captionMax: 2200,
      hashtagsMax: 30,
      mediaRequired: true,
      maxItems: 1,
      allowMixed: false,
      video: { maxBytes: 300 * MB, mimeTypes: VIDEO_MIME, minSeconds: 3, maxSeconds: 900, recommendedAspect: 9 / 16 },
    },
    story: {
      label: 'Instagram Story',
      captionMax: 0,
      mediaRequired: true,
      maxItems: 1,
      allowMixed: false,
      image: { maxBytes: 8 * MB, mimeTypes: ['image/jpeg'] },
      video: { maxBytes: 100 * MB, mimeTypes: VIDEO_MIME, minSeconds: 3, maxSeconds: 60, recommendedAspect: 9 / 16 },
    },
  },
  facebook: {
    feed: {
      label: 'Facebook Page post',
      captionMax: 63206,
      mediaRequired: false,
      maxItems: 10,
      allowMixed: false,
      maxVideos: 1,
      image: { maxBytes: 10 * MB, mimeTypes: IMAGE_COMMON },
      video: { maxBytes: 10 * GB, mimeTypes: VIDEO_MIME, minSeconds: 1, maxSeconds: 240 * 60 },
    },
    reel: {
      label: 'Facebook Reel',
      captionMax: 2200,
      mediaRequired: true,
      maxItems: 1,
      allowMixed: false,
      video: { maxBytes: 1 * GB, mimeTypes: VIDEO_MIME, minSeconds: 3, maxSeconds: 90, minAspect: 9 / 16 - 0.01, maxAspect: 9 / 16 + 0.01 },
    },
  },
  tiktok: {
    video: {
      label: 'TikTok video',
      captionMax: 2200,
      mediaRequired: true,
      maxItems: 1,
      allowMixed: false,
      video: { maxBytes: 4 * GB, mimeTypes: [...VIDEO_MIME, 'video/webm'], minSeconds: 3, maxSeconds: 600, recommendedAspect: 9 / 16 },
    },
    photo: {
      label: 'TikTok photo post',
      captionMax: 4000,
      titleMax: 90,
      mediaRequired: true,
      maxItems: 35,
      allowMixed: false,
      image: { maxBytes: 20 * MB, mimeTypes: ['image/jpeg', 'image/webp'] },
    },
  },
  youtube: {
    short: {
      label: 'YouTube Short',
      captionMax: 5000,
      titleMax: 100,
      titleRequired: true,
      mediaRequired: true,
      maxItems: 1,
      allowMixed: false,
      // Shorts must be square or vertical and at most 3 minutes.
      video: { maxBytes: 256 * GB, mimeTypes: [...VIDEO_MIME, 'video/webm'], minSeconds: 1, maxSeconds: 180, maxAspect: 1, recommendedAspect: 9 / 16 },
    },
  },
  linkedin: {
    post: {
      label: 'LinkedIn post',
      captionMax: 3000,
      mediaRequired: false,
      maxItems: 20,
      allowMixed: false,
      maxVideos: 1,
      image: { maxBytes: 36 * MB, mimeTypes: ['image/jpeg', 'image/png', 'image/gif'] },
      video: { maxBytes: 5 * GB, mimeTypes: VIDEO_MIME, minSeconds: 3, maxSeconds: 30 * 60 },
    },
  },
  x: {
    post: {
      label: 'X post',
      captionMax: 280,
      captionCounting: 'x',
      mediaRequired: false,
      maxItems: 4,
      allowMixed: false,
      maxVideos: 1,
      image: { maxBytes: 5 * MB, mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] },
      video: { maxBytes: 512 * MB, mimeTypes: VIDEO_MIME, minSeconds: 0.5, maxSeconds: 140 },
    },
  },
}

export interface Issue {
  level: 'error' | 'warning'
  field: 'caption' | 'title' | 'media' | 'format'
  message: string
  /** Index into content.media, when the issue is about one file. */
  mediaIndex?: number
}

const URL_RE = /https?:\/\/[^\s]+/g
const HASHTAG_RE = /(^|\s)#[\p{L}\p{N}_]+/gu

/** X counts most Latin/punctuation as 1, everything else (CJK, emoji) as 2, and any URL as 23. */
export function countXChars(text: string): number {
  const urls = text.match(URL_RE) ?? []
  let rest = text.replace(URL_RE, '')
  let count = urls.length * 23
  for (const ch of rest) {
    const cp = ch.codePointAt(0)!
    const light =
      cp <= 4351 || (cp >= 8192 && cp <= 8205) || (cp >= 8208 && cp <= 8223) || (cp >= 8242 && cp <= 8247)
    count += light ? 1 : 2
  }
  return count
}

export function countCaption(text: string, counting: FormatRules['captionCounting'] = 'codepoints'): number {
  return counting === 'x' ? countXChars(text) : [...text].length
}

export function countHashtags(text: string): number {
  return (text.match(HASHTAG_RE) ?? []).length
}

export function getRules(platform: Platform, format: string): FormatRules | undefined {
  return RULES[platform]?.[format]
}

const fmtBytes = (n: number) => (n >= GB ? `${+(n / GB).toFixed(1)} GB` : `${+(n / MB).toFixed(1)} MB`)
/** 45 -> "45s", 181 -> "3:01 min", so a file just over a limit never reads the same as the limit. */
const fmtSecs = (s: number) => {
  if (s < 60) return `${+s.toFixed(1)}s`
  const whole = Math.round(s)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')} min`
}

function checkMedia(m: MediaInfo, i: number, rules: FormatRules, issues: Issue[]) {
  const r = m.kind === 'image' ? rules.image : rules.video
  const what = m.kind === 'image' ? 'Image' : 'Video'
  const err = (message: string) => issues.push({ level: 'error', field: 'media', message, mediaIndex: i })

  if (!r) {
    err(`${rules.label} does not accept ${m.kind}s`)
    return
  }
  if (!r.mimeTypes.includes(m.mimeType)) {
    err(`${what} ${i + 1} is ${m.mimeType}; ${rules.label} accepts ${r.mimeTypes.join(', ')}`)
  }
  if (m.sizeBytes > r.maxBytes) {
    err(`${what} ${i + 1} is ${fmtBytes(m.sizeBytes)}; the limit is ${fmtBytes(r.maxBytes)}`)
  }
  if (m.width && m.height) {
    const aspect = m.width / m.height
    if ((r.minAspect && aspect < r.minAspect - 0.005) || (r.maxAspect && aspect > r.maxAspect + 0.005)) {
      err(`${what} ${i + 1} has aspect ratio ${aspect.toFixed(2)}; ${rules.label} needs ${r.minAspect?.toFixed(2) ?? 'any'}–${r.maxAspect?.toFixed(2) ?? 'any'}`)
    } else if (m.kind === 'video' && rules.video?.recommendedAspect && Math.abs(aspect - rules.video.recommendedAspect) > 0.02) {
      issues.push({ level: 'warning', field: 'media', mediaIndex: i, message: `${what} ${i + 1} is not 9:16 vertical; it may be cropped or letterboxed` })
    }
  }
  if (m.kind === 'video' && rules.video) {
    const d = m.durationSeconds
    if (d === undefined) {
      issues.push({ level: 'warning', field: 'media', mediaIndex: i, message: `Video ${i + 1} length is unknown; can't check the ${fmtSecs(rules.video.maxSeconds)} limit` })
    } else if (d < rules.video.minSeconds || d > rules.video.maxSeconds) {
      err(`Video ${i + 1} is ${fmtSecs(d)}; ${rules.label} needs ${fmtSecs(rules.video.minSeconds)}–${fmtSecs(rules.video.maxSeconds)}`)
    }
  }
}

/** Check one platform's version of a post. Errors block scheduling; warnings don't. */
export function validate(content: TargetContent): Issue[] {
  const rules = getRules(content.platform, content.format)
  if (!rules) return [{ level: 'error', field: 'format', message: `Unknown format "${content.format}" for ${content.platform}` }]

  const issues: Issue[] = []
  const media = content.media

  const length = countCaption(content.caption, rules.captionCounting)
  if (rules.captionMax === 0 && content.caption.trim()) {
    issues.push({ level: 'warning', field: 'caption', message: `${rules.label} has no caption; the text will not be posted` })
  } else if (length > rules.captionMax) {
    issues.push({ level: 'error', field: 'caption', message: `Caption is ${length} characters; ${rules.label} allows ${rules.captionMax}` })
  }
  if (rules.hashtagsMax !== undefined) {
    const tags = countHashtags(content.caption)
    if (tags > rules.hashtagsMax) {
      issues.push({ level: 'error', field: 'caption', message: `${tags} hashtags; ${rules.label} allows ${rules.hashtagsMax}` })
    }
  }

  const title = content.title?.trim() ?? ''
  if (rules.titleRequired && !title) issues.push({ level: 'error', field: 'title', message: `${rules.label} needs a title` })
  if (rules.titleMax && [...title].length > rules.titleMax) {
    issues.push({ level: 'error', field: 'title', message: `Title is ${[...title].length} characters; ${rules.label} allows ${rules.titleMax}` })
  }

  if (rules.mediaRequired && media.length === 0) {
    issues.push({ level: 'error', field: 'media', message: `${rules.label} needs ${rules.image && rules.video ? 'an image or video' : rules.video ? 'a video' : 'an image'}` })
  }
  if (!rules.mediaRequired && media.length === 0 && !content.caption.trim()) {
    issues.push({ level: 'error', field: 'caption', message: 'Post is empty' })
  }
  if (media.length > rules.maxItems) {
    issues.push({ level: 'error', field: 'media', message: `${media.length} files; ${rules.label} allows ${rules.maxItems}` })
  }
  const videos = media.filter((m) => m.kind === 'video').length
  if (!rules.allowMixed && videos > 0 && videos < media.length) {
    issues.push({ level: 'error', field: 'media', message: `${rules.label} can't mix images and videos in one post` })
  }
  if (rules.maxVideos !== undefined && videos > rules.maxVideos) {
    issues.push({ level: 'error', field: 'media', message: `${videos} videos; ${rules.label} allows ${rules.maxVideos}` })
  }
  if (rules.allowMixed && rules.maxItems > 1 && media.length === 1 && media[0].kind === 'video' && content.platform === 'instagram') {
    issues.push({ level: 'warning', field: 'format', message: 'A single video on Instagram is published as a Reel; consider the Reel format' })
  }

  media.forEach((m, i) => checkMedia(m, i, rules, issues))
  return issues
}

export const hasErrors = (issues: Issue[]) => issues.some((i) => i.level === 'error')
