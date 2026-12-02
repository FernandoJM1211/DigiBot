import { createKategori } from '../../../services/admin-content.service'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const input = parseKategoriBody(await readBody(event))

  return {
    success: true,
    message: 'Kategori berhasil ditambahkan.',
    data: await createKategori(input),
  }
})
