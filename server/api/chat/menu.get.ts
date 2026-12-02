import { getChatMenu } from '../../services/content.service'

/** Publik: daftar kategori + pertanyaan siap pakai (tanpa jawaban). */
export default defineEventHandler(async () => {
  return {
    success: true,
    data: await getChatMenu(),
  }
})
