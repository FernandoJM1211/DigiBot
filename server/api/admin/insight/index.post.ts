import { generateInsight } from '../../../services/insight.service'

/**
 * Membuat rangkuman AI. `{ jenis, hari, paksa }` — `paksa: true` = tombol Rangkum (maks. sekali per 5 menit),
 * `paksa: false` = otomatis (hanya bila rangkuman > 6 jam dan ada data baru). K-27.
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  assertRateLimit(`insight:${getClientIp(event)}`, 20, 3_600_000, 'Terlalu banyak permintaan rangkuman. Coba lagi nanti.')

  const body = await readBody<{ jenis?: unknown, hari?: unknown, paksa?: unknown }>(event)
  const target = parseInsightTarget(body)

  return { success: true, data: await generateInsight(target, body?.paksa === true) }
})
