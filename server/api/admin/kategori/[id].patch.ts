import { updateKategori } from '../../../services/admin-content.service'

/** Mengubah data lengkap, atau hanya status bila body berisi `{ status }` saja. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = requireRouterParam(event, 'id', 'ID kategori')

  const body = await readBody(event)
  const input = isStatusOnly(body) ? parseStatusBody(body) : parseKategoriBody(body)

  return {
    success: true,
    message: 'Kategori berhasil diperbarui.',
    data: await updateKategori(id, input),
  }
})
