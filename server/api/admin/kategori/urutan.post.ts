import { reorderKategori } from '../../../services/admin-content.service'

/** Menyimpan urutan kategori hasil seret-lepas. Body: `{ ids: string[] }` sesuai urutan baru. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const ids = parseOrderBody(await readBody(event))

  return {
    success: true,
    message: 'Urutan kategori disimpan.',
    data: { jumlah: await reorderKategori(ids) },
  }
})
