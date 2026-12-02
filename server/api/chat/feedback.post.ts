import { saveFeedback } from '../../services/log.service'
import { FEEDBACK } from '../../../shared/utils/status'

/** Publik: penilaian 👍/👎 atas satu jawaban. */
export default defineEventHandler(async (event) => {
  assertRateLimit(`feedback:${getClientIp(event)}`, 30, 60_000, 'Terlalu banyak permintaan. Silakan tunggu sebentar.')

  const body = await readBody<{ logId?: unknown, logRef?: unknown, feedback?: unknown }>(event)
  const logId = requireText(body?.logId, 'Jawaban', 64)
  const logRef = requireText(body?.logRef, 'Referensi jawaban', 128)
  const feedback = requireOneOf(body?.feedback, Object.values(FEEDBACK), 'Penilaian')

  await saveFeedback(logId, logRef, feedback)

  return { success: true, message: 'Terima kasih atas penilaian Anda.' }
})
