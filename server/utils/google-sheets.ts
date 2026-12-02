import { google, type sheets_v4 } from 'googleapis'

/**
 * Akses Google Sheets sebagai database (satu spreadsheet: GOOGLE_SPREADSHEET_ID).
 *
 * Seluruh penulisan memakai valueInputOption RAW agar input pengguna
 * tidak pernah dieksekusi sebagai formula spreadsheet.
 */

let sheetsClient: sheets_v4.Sheets | null = null

/**
 * Kredensial Service Account:
 * - `GOOGLE_SERVICE_ACCOUNT_JSON` : isi file JSON (mentah atau base64) — untuk hosting tanpa
 *   file kredensial, mis. Vercel;
 * - `GOOGLE_APPLICATION_CREDENTIALS` : path file JSON — untuk development lokal.
 */
function readServiceAccountCredentials(): Record<string, unknown> | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim()
  if (!raw) return null

  const json = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8')

  try {
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON bukan JSON/base64 yang valid.')
  }
}

export function getSheetsClient(): sheets_v4.Sheets {
  if (sheetsClient) return sheetsClient

  const credentials = readServiceAccountCredentials()
  const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS

  if (!credentials && !credentialsPath) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON atau GOOGLE_APPLICATION_CREDENTIALS belum dikonfigurasi.')
  }

  const auth = new google.auth.GoogleAuth({
    ...(credentials ? { credentials } : { keyFile: credentialsPath }),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })

  sheetsClient = google.sheets({ version: 'v4', auth })

  return sheetsClient
}

export function getSpreadsheetId(): string {
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID

  if (!spreadsheetId) {
    throw new Error('GOOGLE_SPREADSHEET_ID belum dikonfigurasi.')
  }

  return spreadsheetId
}

export function quoteSheetName(sheetName: string): string {
  return `'${sheetName.replace(/'/g, "''")}'`
}

/* ------------------------------------------------------------------ */
/* Kuota Google Sheets API                                             */
/* ------------------------------------------------------------------ */
/*
 * Google membatasi ±60 permintaan baca per menit per akun (service account). Untuk menghemat kuota:
 * 1. Cache baca singkat (READ_CACHE_TTL_MS) per sheet + penggabungan pembacaan bersamaan.
 *    Cache sheet DIHAPUS setiap ada penulisan ke sheet tersebut dari server ini.
 *    Konten chat (menu, pengetahuan) punya cache lebih panjang di server/services/content.service.ts.
 * 2. Coba ulang otomatis bila Google membalas 429 (kuota habis) / 5xx sementara.
 */

const READ_CACHE_TTL_MS = 3_000
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000]

type CacheEntry = { expiresAt: number, promise: Promise<string[][]> }
const readCache = new Map<string, CacheEntry>()

function errorStatus(error: unknown): number {
  const value = error as { code?: unknown, status?: unknown, response?: { status?: unknown } } | null
  return Number(value?.response?.status ?? value?.code ?? value?.status)
}

function isRetryableError(error: unknown, onlyQuota: boolean): boolean {
  const status = errorStatus(error)
  if (status === 429) return true
  return !onlyQuota && (status === 500 || status === 502 || status === 503)
}

async function withRetry<T>(operation: () => Promise<T>, options: { onlyQuota?: boolean } = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation()
    } catch (error) {
      const delay = RETRY_DELAYS_MS[attempt]
      if (delay === undefined || !isRetryableError(error, Boolean(options.onlyQuota))) throw error
      // Jitter kecil agar permintaan yang gagal bersamaan tidak mencoba ulang serentak.
      await new Promise((resolve) => setTimeout(resolve, delay + Math.floor(Math.random() * 300)))
    }
  }
}

/** Salinan baris agar pemanggil tidak mengubah isi cache. */
const cloneRows = (rows: string[][]) => rows.map((row) => [...row])

const invalidate = (sheetName: string) => readCache.delete(sheetName)

/** Membaca seluruh isi satu sheet (baris 1 = header). */
export async function getSheetValues(sheetName: string): Promise<string[][]> {
  const cached = readCache.get(sheetName)

  if (cached && cached.expiresAt > Date.now()) {
    return cloneRows(await cached.promise)
  }

  const promise = withRetry(async () => {
    const response = await getSheetsClient().spreadsheets.values.get({
      spreadsheetId: getSpreadsheetId(),
      range: quoteSheetName(sheetName),
    })

    return (response.data.values ?? []) as string[][]
  })

  const entry: CacheEntry = { expiresAt: Date.now() + READ_CACHE_TTL_MS, promise }
  readCache.set(sheetName, entry)

  try {
    return cloneRows(await promise)
  } catch (error) {
    // Pembacaan gagal tidak disimpan di cache.
    if (readCache.get(sheetName) === entry) readCache.delete(sheetName)
    throw error
  }
}

/** Membaca beberapa sheet sekaligus dalam SATU request (hemat kuota). */
export async function getManySheetValues(sheetNames: string[]): Promise<Record<string, string[][]>> {
  const response = await withRetry(() => getSheetsClient().spreadsheets.values.batchGet({
    spreadsheetId: getSpreadsheetId(),
    ranges: sheetNames.map(quoteSheetName),
  }))

  const ranges = response.data.valueRanges ?? []

  return Object.fromEntries(
    sheetNames.map((name, index) => [name, (ranges[index]?.values ?? []) as string[][]]),
  )
}

/**
 * Menambah baris di akhir sheet. Mengembalikan nomor baris (1-based) baris pertama yang ditulis,
 * atau null bila Google tidak mengembalikan rentangnya.
 */
export async function appendSheetRows(sheetName: string, rows: string[][]): Promise<number | null> {
  if (rows.length === 0) return null

  let updatedRange: string | null | undefined

  await write(sheetName, async () => {
    const response = await getSheetsClient().spreadsheets.values.append({
      spreadsheetId: getSpreadsheetId(),
      range: quoteSheetName(sheetName),
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: rows },
    })
    updatedRange = response.data.updates?.updatedRange
  })

  // Contoh: 'log_chat'!A124:K124
  const match = updatedRange?.match(/!A(\d+)/)
  return match ? Number(match[1]) : null
}

/** Memperbarui banyak baris sekaligus dalam satu request (mulai kolom A). */
export async function updateSheetRows(
  sheetName: string,
  updates: { rowNumber: number, values: string[] }[],
): Promise<void> {
  if (updates.length === 0) return

  await write(sheetName, () => getSheetsClient().spreadsheets.values.batchUpdate({
    spreadsheetId: getSpreadsheetId(),
    requestBody: {
      valueInputOption: 'RAW',
      data: updates.map((update) => ({
        range: `${quoteSheetName(sheetName)}!A${update.rowNumber}`,
        values: [update.values],
      })),
    },
  }))
}

/** Membaca rentang kecil, mis. `A10:K10` (tanpa cache). */
export async function getSheetRange(sheetName: string, a1Range: string): Promise<string[][]> {
  const response = await withRetry(() => getSheetsClient().spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `${quoteSheetName(sheetName)}!${a1Range}`,
  }))

  return (response.data.values ?? []) as string[][]
}

/** Menulis rentang kecil, mis. satu sel `J10`. */
export async function updateSheetRange(sheetName: string, a1Range: string, values: string[][]): Promise<void> {
  await write(sheetName, () => getSheetsClient().spreadsheets.values.update({
    spreadsheetId: getSpreadsheetId(),
    range: `${quoteSheetName(sheetName)}!${a1Range}`,
    valueInputOption: 'RAW',
    requestBody: { values },
  }))
}

/**
 * Penulisan: cache sheet dihapus sebelum & sesudah menulis. Coba ulang HANYA untuk 429
 * (permintaan ditolak sebelum diproses) — pada 5xx penulisan mungkin sudah tersimpan,
 * sehingga mengulang `append` bisa membuat baris ganda.
 */
async function write(sheetName: string, operation: () => Promise<unknown>): Promise<void> {
  invalidate(sheetName)
  try {
    await withRetry(operation, { onlyQuota: true })
  } finally {
    invalidate(sheetName)
  }
}
