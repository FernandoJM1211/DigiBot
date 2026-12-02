import { listMasukan } from '../../../services/masukan.service'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  return { success: true, data: await listMasukan() }
})
