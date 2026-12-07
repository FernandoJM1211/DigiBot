import { answerFaq } from '../../services/chat.service'

/** Publik: jawaban untuk card pertanyaan siap pakai yang dipilih peserta. */
export default defineEventHandler(async (event) => {
  // 20/menit cukup untuk peserta; setiap klik menulis satu baris log ke Sheets (audit K-29).
  assertRateLimit(`faq:${getClientIp(event)}`, 20, 60_000, 'Terlalu banyak permintaan. Silakan tunggu sebentar.')

  const body = await readBody<{ pertanyaanId?: unknown, sesiId?: unknown }>(event)
  const pertanyaanId = requireText(body?.pertanyaanId, 'Pertanyaan', 64)

  return {
    success: true,
    data: await answerFaq(pertanyaanId, optionalSessionId(body?.sesiId)),
  }
})
