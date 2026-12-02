import { describe, expect, it } from 'vitest'
import { buildStoragePath, isOwnedPath, mediaKind } from './media'

const owner = '11111111-2222-3333-4444-555555555555'
const other = '99999999-2222-3333-4444-555555555555'

describe('media helpers', () => {
  it('classifies supported types', () => {
    expect(mediaKind('image/jpeg')).toBe('image')
    expect(mediaKind('video/quicktime')).toBe('video')
    expect(mediaKind('application/pdf')).toBeNull()
    expect(mediaKind('image/svg+xml')).toBeNull()
  })

  it('builds paths inside the owner folder', () => {
    const path = buildStoragePath(owner, 'video/mp4')
    expect(path).toMatch(new RegExp(`^${owner}/[0-9a-f-]{36}\\.mp4$`))
    expect(isOwnedPath(owner, path)).toBe(true)
  })

  it('rejects other owners and path tricks', () => {
    const path = buildStoragePath(owner, 'image/png')
    expect(isOwnedPath(other, path)).toBe(false)
    expect(isOwnedPath(owner, `${owner}/../${other}/x.png`)).toBe(false)
    expect(isOwnedPath(owner, `${owner}/sub/${crypto.randomUUID()}.png`)).toBe(false)
  })

  it('refuses unsupported types', () => {
    expect(() => buildStoragePath(owner, 'text/html')).toThrow()
  })
})
