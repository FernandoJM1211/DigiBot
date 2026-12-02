import { listPengetahuan } from '../../../services/admin-content.service'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  return { success: true, data: await listPengetahuan() }
})
