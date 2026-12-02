import { getStats } from '../../services/stats.service'

const ALLOWED_DAYS = [7, 30, 90]

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const days = Number(getQuery(event).hari)

  return {
    success: true,
    data: await getStats(ALLOWED_DAYS.includes(days) ? days : 7),
  }
})
