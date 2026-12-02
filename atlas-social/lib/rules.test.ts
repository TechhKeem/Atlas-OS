import { describe, expect, it } from 'vitest'
import { countHashtags, countXChars, hasErrors, validate } from './rules'
import type { MediaInfo, TargetContent } from './platforms/types'

const MB = 1024 * 1024
const jpeg = (w = 1080, h = 1350, size = 2 * MB): MediaInfo => ({ kind: 'image', mimeType: 'image/jpeg', sizeBytes: size, width: w, height: h })
const png = (): MediaInfo => ({ kind: 'image', mimeType: 'image/png', sizeBytes: MB, width: 1080, height: 1080 })
const mp4 = (seconds: number, w = 1080, h = 1920, size = 50 * MB): MediaInfo => ({
  kind: 'video',
  mimeType: 'video/mp4',
  sizeBytes: size,
  width: w,
  height: h,
  durationSeconds: seconds,
})

const post = (over: Partial<TargetContent> & Pick<TargetContent, 'platform' | 'format'>): TargetContent => ({
  caption: 'Hello',
  media: [],
  ...over,
})

const errors = (c: TargetContent) => validate(c).filter((i) => i.level === 'error').map((i) => i.message)
const warnings = (c: TargetContent) => validate(c).filter((i) => i.level === 'warning').map((i) => i.message)

describe('countXChars', () => {
  it('counts Latin text one per character', () => {
    expect(countXChars('hello world')).toBe(11)
  })
  it('counts every URL as 23', () => {
    expect(countXChars('see https://example.com/a/very/long/path?x=1')).toBe(4 + 23)
  })
  it('counts CJK and emoji as 2', () => {
    expect(countXChars('日本')).toBe(4)
    expect(countXChars('🚀')).toBe(2)
  })
})

describe('countHashtags', () => {
  it('counts hashtags but not mid-word #', () => {
    expect(countHashtags('#money tips #FinTok and C# code #1')).toBe(3)
  })
})

describe('validate', () => {
  it('passes a valid Instagram carousel', () => {
    expect(validate(post({ platform: 'instagram', format: 'feed', media: [jpeg(), jpeg()] }))).toEqual([])
  })

  it('rejects an unknown format', () => {
    expect(errors(post({ platform: 'x', format: 'reel' }))).toEqual(['Unknown format "reel" for x'])
  })

  it('enforces caption length', () => {
    expect(hasErrors(validate(post({ platform: 'linkedin', format: 'post', caption: 'a'.repeat(3000) })))).toBe(false)
    expect(errors(post({ platform: 'linkedin', format: 'post', caption: 'a'.repeat(3001) }))[0]).toMatch(/3001 characters/)
  })

  it('uses weighted counting for X', () => {
    const caption = '🚀'.repeat(141) // 282 weighted
    expect(errors(post({ platform: 'x', format: 'post', caption }))[0]).toMatch(/282 characters; X post allows 280/)
  })

  it('limits Instagram hashtags to 30', () => {
    const caption = Array.from({ length: 31 }, (_, i) => `#tag${i}`).join(' ')
    expect(errors(post({ platform: 'instagram', format: 'feed', caption, media: [jpeg()] }))).toContain('31 hashtags; Instagram post / carousel allows 30')
  })

  it('requires media where the format needs it', () => {
    expect(errors(post({ platform: 'instagram', format: 'reel' }))).toContain('Instagram Reel needs a video')
    expect(errors(post({ platform: 'youtube', format: 'short', title: 't' }))).toContain('YouTube Short needs a video')
  })

  it('rejects an empty text-only post', () => {
    expect(errors(post({ platform: 'x', format: 'post', caption: '  ' }))).toContain('Post is empty')
  })

  it('rejects PNG on Instagram (API only takes JPEG)', () => {
    expect(errors(post({ platform: 'instagram', format: 'feed', media: [png()] }))[0]).toMatch(/image\/png/)
  })

  it('rejects Instagram feed images outside 4:5 to 1.91:1', () => {
    expect(errors(post({ platform: 'instagram', format: 'feed', media: [jpeg(1080, 1920)] }))[0]).toMatch(/aspect ratio 0.56/)
    expect(errors(post({ platform: 'instagram', format: 'feed', media: [jpeg(1080, 1350)] }))).toEqual([])
  })

  it('enforces video duration', () => {
    expect(errors(post({ platform: 'youtube', format: 'short', title: 'Tip', media: [mp4(181)] }))).toEqual([
      'Video 1 is 3:01 min; YouTube Short needs 1s–3:00 min',
    ])
    expect(errors(post({ platform: 'youtube', format: 'short', title: 'Tip', media: [mp4(180)] }))).toEqual([])
    expect(errors(post({ platform: 'x', format: 'post', media: [mp4(141)] }))).toEqual(['Video 1 is 2:21 min; X post needs 0.5s–2:20 min'])
    expect(errors(post({ platform: 'instagram', format: 'reel', media: [mp4(2)] }))).toEqual(['Video 1 is 2s; Instagram Reel needs 3s–15:00 min'])
  })

  it('requires Shorts to be square or vertical', () => {
    expect(errors(post({ platform: 'youtube', format: 'short', title: 'Tip', media: [mp4(30, 1920, 1080)] }))[0]).toMatch(/aspect ratio 1.78/)
  })

  it('requires and limits YouTube titles', () => {
    expect(errors(post({ platform: 'youtube', format: 'short', media: [mp4(30)] }))).toContain('YouTube Short needs a title')
    expect(errors(post({ platform: 'youtube', format: 'short', title: 'x'.repeat(101), media: [mp4(30)] }))[0]).toMatch(/101 characters/)
  })

  it('limits X to 4 images and forbids mixing', () => {
    expect(errors(post({ platform: 'x', format: 'post', media: [jpeg(), jpeg(), jpeg(), jpeg(), jpeg()] }))).toContain('5 files; X post allows 4')
    expect(errors(post({ platform: 'x', format: 'post', media: [jpeg(), mp4(10)] }))).toContain("X post can't mix images and videos in one post")
  })

  it('allows mixing in Instagram carousels', () => {
    expect(errors(post({ platform: 'instagram', format: 'feed', media: [jpeg(), mp4(20, 1080, 1350)] }))).toEqual([])
  })

  it('enforces file size', () => {
    expect(errors(post({ platform: 'x', format: 'post', media: [jpeg(1000, 1000, 6 * MB)] }))[0]).toMatch(/6 MB; the limit is 5 MB/)
  })

  it('warns, not errors, for non-vertical Reels and unknown durations', () => {
    const c = post({ platform: 'instagram', format: 'reel', media: [mp4(30, 1080, 1080)] })
    expect(errors(c)).toEqual([])
    expect(warnings(c)[0]).toMatch(/not 9:16/)
    const unknown = post({ platform: 'tiktok', format: 'video', media: [{ ...mp4(0), durationSeconds: undefined }] })
    expect(errors(unknown)).toEqual([])
    expect(warnings(unknown)[0]).toMatch(/length is unknown/)
  })

  it('warns that Story captions are dropped', () => {
    expect(warnings(post({ platform: 'instagram', format: 'story', media: [jpeg()] }))[0]).toMatch(/no caption/)
  })

  it('rejects images on video-only formats', () => {
    expect(errors(post({ platform: 'tiktok', format: 'video', media: [jpeg()] }))).toContain('TikTok video does not accept images')
  })
})
