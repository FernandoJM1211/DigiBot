import { createTable } from './sheet-table'

/** Sheet `kategori` — kategori pertanyaan siap pakai (docs/04). */
export const KATEGORI_COLUMNS = [
  'kategori_id',
  'nama',
  'deskripsi',
  'ikon',
  'urutan',
  'status',
  'created_at',
  'updated_at',
] as const

export const kategoriTable = createTable('kategori', KATEGORI_COLUMNS, 'KAT')
export type KategoriRecord = ReturnType<typeof kategoriTable.parse>[number]
