import { createTable } from './sheet-table'

/** Sheet `pertanyaan` — pertanyaan siap pakai + jawabannya, per kategori (docs/04). */
export const PERTANYAAN_COLUMNS = [
  'pertanyaan_id',
  'kategori_id',
  'pertanyaan',
  'jawaban',
  'urutan',
  'status',
  'created_at',
  'updated_at',
] as const

export const pertanyaanTable = createTable('pertanyaan', PERTANYAAN_COLUMNS, 'FAQ')
export type PertanyaanRecord = ReturnType<typeof pertanyaanTable.parse>[number]
