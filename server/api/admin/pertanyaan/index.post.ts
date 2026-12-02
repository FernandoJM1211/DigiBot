import { createPertanyaan } from '../../../services/admin-content.service'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const input = parsePertanyaanBody(await readBody(event))

  return {
    success: true,
    message: 'Pertanyaan berhasil ditambahkan.',
    data: await createPertanyaan(input),
  }
})
