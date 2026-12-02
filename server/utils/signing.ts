import { createHmac, timingSafeEqual } from 'node:crypto'

/** Kunci HMAC untuk cookie sesi admin & referensi log. */
function getSecret(): string {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET belum dikonfigurasi (minimal 32 karakter).')
  }
  return secret
}

export function sign(value: string): string {
  return createHmac('sha256', getSecret()).update(value).digest('base64url')
}

export function verifySignature(value: string, signature: string): boolean {
  const expected = Buffer.from(sign(value))
  const actual = Buffer.from(signature)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
