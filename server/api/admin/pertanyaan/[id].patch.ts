import { updatePertanyaan } from '../../../services/admin-content.service'

/** Mengubah data lengkap, atau hanya status bila body berisi `{ status }` saja. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = requireRouterParam(event, 'id', 'ID pertanyaan')

  const body = await readBody(event)
  const input = isStatusOnly(body) ? parseStatusBody(body) : parsePertanyaanBody(body)

  return {
    success: true,
    message: 'Pertanyaan berhasil diperbarui.',
    data: await updatePertanyaan(id, input),
  }
})
