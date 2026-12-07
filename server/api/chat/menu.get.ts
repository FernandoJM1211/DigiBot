import { getChatMenu } from '../../services/content.service'

/** Publik: daftar kategori + pertanyaan siap pakai (tanpa jawaban). */
export default defineEventHandler(async (event) => {
  assertRateLimit(`menu:${getClientIp(event)}`, 60, 60_000, 'Terlalu banyak permintaan. Silakan tunggu sebentar.')

  return {
    success: true,
    data: await getChatMenu(),
  }
})
