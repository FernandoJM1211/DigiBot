import { reorderPengetahuan } from '../../../services/admin-content.service'

/** Menyimpan urutan bahan pengetahuan hasil seret-lepas. Body: `{ ids: string[] }` sesuai urutan baru. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const ids = parseOrderBody(await readBody(event))

  return {
    success: true,
    message: 'Urutan bahan pengetahuan disimpan.',
    data: { jumlah: await reorderPengetahuan(ids) },
  }
})
