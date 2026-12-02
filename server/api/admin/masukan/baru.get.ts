import { countMasukanBaru } from '../../../services/masukan.service'

/** Jumlah masukan berstatus BARU (badge di menu admin). */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  return { success: true, data: { jumlah: await countMasukanBaru() } }
})
