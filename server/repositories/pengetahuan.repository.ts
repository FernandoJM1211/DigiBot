import { createTable } from './sheet-table'

/** Sheet `pengetahuan` — bahan bacaan AI untuk pertanyaan bebas (docs/04). */
export const PENGETAHUAN_COLUMNS = [
  'pengetahuan_id',
  'judul',
  'isi',
  'urutan',
  'status',
  'created_at',
  'updated_at',
] as const

export const pengetahuanTable = createTable('pengetahuan', PENGETAHUAN_COLUMNS, 'PGT')
export type PengetahuanRecord = ReturnType<typeof pengetahuanTable.parse>[number]
