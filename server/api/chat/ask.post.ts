import { answerFreeQuestion } from '../../services/chat.service'
import type { ChatHistoryTurn } from '../../../shared/types/chat'
import { LIMITS } from '../../../shared/utils/limits'

/** Memori singkat: 5 tanya-jawab terakhir (docs/08 K-14). */
const MAX_HISTORY_TURNS = 10
const MAX_HISTORY_TEXT = 2_000

function parseHistory(value: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(value)) return []

  const turns = value
    .slice(-MAX_HISTORY_TURNS)
    .filter((turn): turn is { role: string, text: string } =>
      typeof turn === 'object' && turn !== null
      && (turn.role === 'user' || turn.role === 'model')
      && typeof turn.text === 'string' && turn.text.trim() !== '')
    .map((turn) => ({ role: turn.role as ChatHistoryTurn['role'], text: turn.text.trim().slice(0, MAX_HISTORY_TEXT) }))

  // Gemini mengharapkan percakapan diawali pengguna.
  while (turns[0]?.role === 'model') turns.shift()

  return turns
}

/** Publik: pertanyaan bebas yang dijawab AI berdasarkan bahan pengetahuan. */
export default defineEventHandler(async (event) => {
  const ip = getClientIp(event)
  assertRateLimit(`ask-minute:${ip}`, 10, 60_000, 'Anda terlalu cepat bertanya. Silakan tunggu sekitar satu menit.')
  assertRateLimit(`ask-day:${ip}`, 30, 86_400_000, 'Batas pertanyaan bebas hari ini sudah tercapai. Silakan hubungi admin melalui WhatsApp.')

  const body = await readBody<{ pertanyaan?: unknown, riwayat?: unknown, sesiId?: unknown, lewatiFaq?: unknown }>(event)
  const question = requireText(body?.pertanyaan, 'Pertanyaan', LIMITS.pertanyaanBebas)

  return {
    success: true,
    data: await answerFreeQuestion({
      question,
      history: parseHistory(body?.riwayat),
      sesiId: optionalSessionId(body?.sesiId),
      skipFaq: body?.lewatiFaq === true,
    }),
  }
})
