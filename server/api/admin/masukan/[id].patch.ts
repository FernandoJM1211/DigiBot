import { setMasukanStatus } from '../../../services/masukan.service'
import { MASUKAN_STATUS } from '../../../../shared/utils/status'

/** Mengubah status masukan: BARU / DIBACA / ARSIP. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = requireRouterParam(event, 'id', 'ID masukan')

  const body = await readBody<{ status?: unknown }>(event)
  const status = requireOneOf(body?.status, Object.values(MASUKAN_STATUS), 'Status')

  return { success: true, data: await setMasukanStatus(id, status) }
})
