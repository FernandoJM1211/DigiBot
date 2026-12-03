import type { InsightTarget } from '../services/insight.service'

const ALLOWED_DAYS = [7, 30, 90]

/** Validasi target insight dari query/body: `jenis` statistik|masukan, `hari` 7|30|90 (statistik saja). */
export function parseInsightTarget(input: { jenis?: unknown, hari?: unknown } | null | undefined): InsightTarget {
  const jenis = requireOneOf(input?.jenis, ['statistik', 'masukan'] as const, 'Jenis rangkuman')
  if (jenis === 'masukan') return { jenis, hari: 0 }

  const hari = Number(input?.hari)
  if (!ALLOWED_DAYS.includes(hari)) throw createError({ statusCode: 400, statusMessage: 'Periode tidak valid.' })
  return { jenis, hari }
}
