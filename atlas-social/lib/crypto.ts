import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

// AES-256-GCM for platform tokens at rest.
// Format: "v1.<iv b64>.<auth tag b64>.<ciphertext b64>" so the scheme can be rotated later.

const VERSION = 'v1'

function loadKey(key?: string): Buffer {
  const raw = key ?? process.env.TOKEN_ENCRYPTION_KEY
  if (!raw) throw new Error('Missing environment variable TOKEN_ENCRYPTION_KEY (see .env.example)')
  const buf = Buffer.from(raw, 'base64')
  if (buf.length !== 32) throw new Error('TOKEN_ENCRYPTION_KEY must be 32 bytes, base64-encoded')
  return buf
}

export function encryptToken(plaintext: string, key?: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', loadKey(key), iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [VERSION, iv.toString('base64'), tag.toString('base64'), ciphertext.toString('base64')].join('.')
}

export function decryptToken(payload: string, key?: string): string {
  const [version, iv, tag, ciphertext] = payload.split('.')
  if (version !== VERSION || !iv || !tag || ciphertext === undefined) {
    throw new Error('Unrecognised token ciphertext format')
  }
  const decipher = createDecipheriv('aes-256-gcm', loadKey(key), Buffer.from(iv, 'base64'))
  decipher.setAuthTag(Buffer.from(tag, 'base64'))
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64')), decipher.final()]).toString('utf8')
}
