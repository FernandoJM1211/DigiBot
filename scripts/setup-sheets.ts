/**
 * Menyiapkan spreadsheet: membuat sheet yang belum ada beserta header di baris 1.
 * Sheet yang sudah ada TIDAK diubah. Tambahkan `--contoh` untuk mengisi data contoh
 * (hanya bila sheet kategori masih kosong).
 *
 *   npm run setup-sheets
 *   npm run setup-sheets -- --contoh
 */
import { getSheetsClient, getSpreadsheetId, getSheetValues, appendSheetRows } from '../server/utils/google-sheets'
import { KATEGORI_COLUMNS } from '../server/repositories/kategori.repository'
import { PERTANYAAN_COLUMNS } from '../server/repositories/pertanyaan.repository'
import { PENGETAHUAN_COLUMNS } from '../server/repositories/pengetahuan.repository'
import { ADMIN_COLUMNS } from '../server/repositories/admin.repository'
import { LOG_COLUMNS, LOG_SHEET } from '../server/repositories/log-chat.repository'
import { MASUKAN_COLUMNS, MASUKAN_SHEET } from '../server/repositories/masukan.repository'
import { INSIGHT_COLUMNS, INSIGHT_SHEET } from '../server/repositories/insight.repository'

const SHEETS: { name: string, columns: readonly string[] }[] = [
  { name: 'kategori', columns: KATEGORI_COLUMNS },
  { name: 'pertanyaan', columns: PERTANYAAN_COLUMNS },
  { name: 'pengetahuan', columns: PENGETAHUAN_COLUMNS },
  { name: LOG_SHEET, columns: LOG_COLUMNS },
  { name: MASUKAN_SHEET, columns: MASUKAN_COLUMNS },
  { name: INSIGHT_SHEET, columns: INSIGHT_COLUMNS },
  { name: 'admin', columns: ADMIN_COLUMNS },
]

async function main() {
  const sheets = getSheetsClient()
  const spreadsheetId = getSpreadsheetId()

  const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties.title' })
  const existing = new Set((meta.data.sheets ?? []).map((sheet) => sheet.properties?.title))

  const missing = SHEETS.filter((sheet) => !existing.has(sheet.name))

  if (missing.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: missing.map((sheet) => ({
          addSheet: { properties: { title: sheet.name, gridProperties: { frozenRowCount: 1 } } },
        })),
      },
    })

    for (const sheet of missing) {
      await appendSheetRows(sheet.name, [[...sheet.columns]])
      console.log(`✔ Sheet "${sheet.name}" dibuat.`)
    }
  }

  // Pastikan header sheet lama sesuai urutan kolom.
  for (const sheet of SHEETS.filter((item) => existing.has(item.name))) {
    const [header = []] = await getSheetValues(sheet.name)
    const same = sheet.columns.every((column, index) => header[index] === column)
    console.log(same ? `• Sheet "${sheet.name}" sudah ada.` : `⚠ Header sheet "${sheet.name}" berbeda dari yang diharapkan:\n  ${sheet.columns.join(' | ')}`)
  }

  if (process.argv.includes('--contoh')) await seedExample()

  console.log('\nSelesai. Bagikan spreadsheet ke email Service Account sebagai Editor bila belum.')
}

async function seedExample() {
  const rows = await getSheetValues('kategori')
  if (rows.length > 1) {
    console.log('• Data contoh dilewati: sheet kategori sudah berisi data.')
    return
  }

  const now = new Date().toISOString()

  await appendSheetRows('kategori', [
    ['KAT-000001', 'VPL', 'Pertanyaan seputar kegiatan VPL', 'i-lucide-graduation-cap', '1', 'ACTIVE', now, now],
  ])
  await appendSheetRows('pertanyaan', [
    ['FAQ-000001', 'KAT-000001', 'Bagaimana cara mendapatkan sertifikat kegiatan VPL?',
      '[CONTOH — ganti dengan jawaban resmi]\nSertifikat dapat diunduh setelah Anda:\n- mengikuti seluruh sesi kegiatan,\n- mengisi absensi setiap sesi, dan\n- mengisi evaluasi kegiatan.',
      '1', 'ACTIVE', now, now],
    ['FAQ-000002', 'KAT-000001', 'Saya tidak bisa mengisi absen VPL, apa yang harus dilakukan?',
      '[CONTOH — ganti dengan jawaban resmi]\nPastikan Anda membuka tautan absensi pada jam yang ditentukan dan sudah masuk dengan akun yang terdaftar. Bila masih gagal, hubungi admin melalui WhatsApp dengan menyertakan nama dan tangkapan layar kendalanya.',
      '2', 'ACTIVE', now, now],
  ])
  await appendSheetRows('pengetahuan', [
    ['PGT-000001', 'Tentang Direktorat (contoh)',
      '[CONTOH — ganti dengan bahan resmi]\nDirektorat Teknologi dan Digitalisasi Pembelajaran menyelenggarakan berbagai kegiatan pembelajaran digital, salah satunya VPL.',
      '1', 'ACTIVE', now, now],
  ])

  console.log('✔ Data contoh ditambahkan (1 kategori, 2 pertanyaan, 1 pengetahuan).')
}

main().catch((error) => {
  console.error('✖ Gagal:', (error as Error).message)
  process.exit(1)
})
