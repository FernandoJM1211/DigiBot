import { createPengetahuan } from '../../../services/admin-content.service'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const input = parsePengetahuanBody(await readBody(event))

  return {
    success: true,
    message: 'Pengetahuan berhasil ditambahkan.',
    data: await createPengetahuan(input),
  }
})
