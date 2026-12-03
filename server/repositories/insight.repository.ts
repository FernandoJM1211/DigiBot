import { appendSheetRows } from '../utils/google-sheets'
import { createTable } from './sheet-table'

/**
 * Sheet `insight` — rangkuman AI terakhir per jenis (K-27, docs/04).
 * Satu baris per `kunci`: `statistik-7`, `statistik-30`, `statistik-90`, `masukan`. Baris diperbarui di tempat.
 */
export const INSIGHT_SHEET = 'insight'

export const INSIGHT_COLUMNS = [
  'kunci',
  'isi',
  'jumlah_data',
  'tanda_data',
  'model',
  'created_at',
  'updated_at',
] as const

export const insightTable = createTable(INSIGHT_SHEET, INSIGHT_COLUMNS, 'INS')
export type InsightRecord = ReturnType<typeof insightTable.parse>[number]

export async function findInsight(kunci: string): Promise<InsightRecord | null> {
  return (await insightTable.findWhere((record) => record.kunci === kunci))[0] ?? null
}

/** Simpan rangkuman: perbarui baris `kunci` bila ada, tambah baris baru bila belum. */
export async function saveInsight(record: Omit<InsightRecord, 'created_at' | 'updated_at'>): Promise<InsightRecord> {
  const now = new Date().toISOString()
  const updated = await insightTable.update(record.kunci, { ...record, updated_at: now })
  if (updated) return updated

  const created: InsightRecord = { ...record, created_at: now, updated_at: now }
  await appendSheetRows(INSIGHT_SHEET, [INSIGHT_COLUMNS.map((column) => created[column] ?? '')])
  return created
}
