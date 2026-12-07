import { randomBytes } from 'node:crypto'
import {
  appendSheetRows,
  getSheetRange,
  getSheetValues,
  updateSheetRange,
} from '../utils/google-sheets'

/**
 * Sheet `log_chat` — satu baris per pertanyaan peserta, untuk statistik admin (docs/04).
 *
 * Berbeda dengan sheet lain, log TIDAK memakai `createTable` karena:
 * - ID dibuat acak (bukan nomor urut) agar tidak perlu membaca seluruh sheet setiap menulis
 *   dan tidak bentrok saat banyak peserta bertanya bersamaan;
 * - feedback ditulis langsung ke satu sel berdasarkan nomor baris.
 */
export const LOG_SHEET = 'log_chat'

export const LOG_COLUMNS = [
  'log_id',
  'sesi_id',
  'jenis',
  'kategori_id',
  'pertanyaan_id',
  'pertanyaan',
  'status',
  'model',
  'durasi_ms',
  'feedback',
  'created_at',
  'updated_at',
] as const

export type LogRecord = { [K in (typeof LOG_COLUMNS)[number]]: string }

const columnLetter = (column: (typeof LOG_COLUMNS)[number]) =>
  String.fromCharCode(65 + LOG_COLUMNS.indexOf(column))

export function generateLogId(): string {
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
  return `LOG-${stamp}-${randomBytes(3).toString('hex')}`
}

/** Menyimpan satu log. Mengembalikan nomor baris di sheet (untuk feedback), atau null. */
export async function appendLog(record: LogRecord): Promise<number | null> {
  return appendSheetRows(LOG_SHEET, [LOG_COLUMNS.map((column) => record[column] ?? '')])
}

export async function findAllLogs(): Promise<LogRecord[]> {
  const rows = await getSheetValues(LOG_SHEET)

  return rows
    .slice(1)
    .filter((row) => row[0])
    .map((row) => Object.fromEntries(LOG_COLUMNS.map((column, index) => [column, row[index] ?? ''])) as LogRecord)
}

/**
 * Menulis feedback ke baris tertentu, setelah memastikan baris itu memang milik `logId`.
 * Hanya SEKALI per log: bila sudah ada penilaian, tidak ditulis ulang (hemat kuota tulis, audit K-29).
 */
export async function updateLogFeedback(rowNumber: number, logId: string, feedback: string): Promise<boolean> {
  const last = columnLetter('updated_at')
  const [row] = await getSheetRange(LOG_SHEET, `A${rowNumber}:${last}${rowNumber}`)
  if (row?.[0] !== logId) return false
  if (row[LOG_COLUMNS.indexOf('feedback')]) return true

  // Kolom feedback, created_at, updated_at berurutan; created_at ditulis ulang apa adanya.
  const from = columnLetter('feedback')
  const createdAt = row[LOG_COLUMNS.indexOf('created_at')] ?? ''

  await updateSheetRange(LOG_SHEET, `${from}${rowNumber}:${last}${rowNumber}`, [[feedback, createdAt, new Date().toISOString()]])
  return true
}
