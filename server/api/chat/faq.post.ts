import { answerFaq } from '../../services/chat.service'

/** Publik: jawaban untuk card pertanyaan siap pakai yang dipilih peserta. */
export default defineEventHandler(async (event) => {
  assertRateLimit(`faq:${getClientIp(event)}`, 60, 60_000, 'Terlalu banyak permintaan. Silakan tunggu sebentar.')

  const body = await readBody<{ pertanyaanId?: unknown, sesiId?: unknown }>(event)
  const pertanyaanId = requireText(body?.pertanyaanId, 'Pertanyaan', 64)

  return {
    success: true,
    data: await answerFaq(pertanyaanId, optionalSessionId(body?.sesiId)),
  }
})
