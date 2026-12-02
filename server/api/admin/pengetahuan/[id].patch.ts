import { updatePengetahuan } from '../../../services/admin-content.service'

/** Mengubah data lengkap, atau hanya status bila body berisi `{ status }` saja. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = requireRouterParam(event, 'id', 'ID pengetahuan')

  const body = await readBody(event)
  const input = isStatusOnly(body) ? parseStatusBody(body) : parsePengetahuanBody(body)

  return {
    success: true,
    message: 'Pengetahuan berhasil diperbarui.',
    data: await updatePengetahuan(id, input),
  }
})
