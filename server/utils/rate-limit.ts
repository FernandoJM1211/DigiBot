import type { H3Event } from 'h3'

/**
 * Pembatas jumlah permintaan sederhana di memori.
 * Catatan: di Vercel setiap instance punya memori sendiri, jadi batas ini berlaku per instance
 * (perlindungan dasar, bukan jaminan mutlak). Lihat docs/07 known issues.
 */
type Bucket = { count: number, resetAt: number }
const buckets = new Map<string, Bucket>()

export function getClientIp(event: H3Event): string {
  return getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
}

/**
 * Melempar 429 bila `key` sudah melewati `limit` dalam jendela `windowMs`.
 */
export function assertRateLimit(key: string, limit: number, windowMs: number, message: string) {
  const now = Date.now()

  // Bersihkan entri kedaluwarsa sesekali agar memori tidak menumpuk.
  if (buckets.size > 5_000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey)
    }
  }

  const bucket = buckets.get(key)

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return
  }

  if (bucket.count >= limit) {
    throw createError({ statusCode: 429, statusMessage: message })
  }

  bucket.count++
}
