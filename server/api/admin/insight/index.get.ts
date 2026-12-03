import { getInsight } from '../../../services/insight.service'

/** Rangkuman AI terakhir (tanpa memanggil AI). `?jenis=statistik&hari=7|30|90` atau `?jenis=masukan`. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const target = parseInsightTarget(getQuery(event))
  return { success: true, data: await getInsight(target) }
})
