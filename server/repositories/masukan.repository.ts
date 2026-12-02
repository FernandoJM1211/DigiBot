import { randomBytes } from 'node:crypto'
import { appendSheetRows } from '../utils/google-sheets'
import { createTable } from './sheet-table'

/**
 * Sheet `masukan` — pesan masukan dari peserta (K-23, docs/04).
 *
 * Masukan baru ditulis dengan ID acak lewat `appendMasukan` (seperti log chat) agar tidak perlu
 * membaca seluruh sheet tiap kiriman dan tidak bentrok bila banyak peserta mengirim bersamaan.
 * Baca & ubah status oleh admin memakai `masukanTable` (createTable).
 */
export const MASUKAN_SHEET = 'masukan'

export const MASUKAN_COLUMNS = [
  'masukan_id',
  'pesan',
  'penilaian',
  'status',
  'created_at',
  'updated_at',
] as const

export const masukanTable = createTable(MASUKAN_SHEET, MASUKAN_COLUMNS, 'MSK')
export type MasukanRecord = ReturnType<typeof masukanTable.parse>[number]

export function generateMasukanId(): string {
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
  return `MSK-${stamp}-${randomBytes(3).toString('hex')}`
}

export async function appendMasukan(record: MasukanRecord): Promise<void> {
  await appendSheetRows(MASUKAN_SHEET, [MASUKAN_COLUMNS.map((column) => record[column] ?? '')])
}
