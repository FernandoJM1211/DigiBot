import { reorderPertanyaan } from '../../../services/admin-content.service'

/** Menyimpan urutan pertanyaan hasil seret-lepas. Body: `{ ids: string[] }` sesuai urutan baru. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const ids = parseOrderBody(await readBody(event))

  return {
    success: true,
    message: 'Urutan pertanyaan disimpan.',
    data: { jumlah: await reorderPertanyaan(ids) },
  }
})
