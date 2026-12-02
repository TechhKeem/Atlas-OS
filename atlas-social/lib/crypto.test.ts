import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { decryptToken, encryptToken } from './crypto'

const key = randomBytes(32).toString('base64')

describe('token encryption', () => {
  it('round-trips', () => {
    const enc = encryptToken('EAAB-secret-token', key)
    expect(enc.startsWith('v1.')).toBe(true)
    expect(enc).not.toContain('secret')
    expect(decryptToken(enc, key)).toBe('EAAB-secret-token')
  })

  it('uses a fresh IV each time', () => {
    expect(encryptToken('same', key)).not.toBe(encryptToken('same', key))
  })

  it('rejects tampered ciphertext', () => {
    const [v, iv, tag, ct] = encryptToken('token', key).split('.')
    const flipped = Buffer.from(ct, 'base64')
    flipped[0] ^= 1
    expect(() => decryptToken([v, iv, tag, flipped.toString('base64')].join('.'), key)).toThrow()
  })

  it('rejects the wrong key', () => {
    const enc = encryptToken('token', key)
    expect(() => decryptToken(enc, randomBytes(32).toString('base64'))).toThrow()
  })

  it('requires a 32-byte key', () => {
    expect(() => encryptToken('x', randomBytes(16).toString('base64'))).toThrow(/32 bytes/)
  })
})
