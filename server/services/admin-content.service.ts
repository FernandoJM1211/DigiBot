import { kategoriTable } from '../repositories/kategori.repository'
import { pertanyaanTable } from '../repositories/pertanyaan.repository'
import { pengetahuanTable } from '../repositories/pengetahuan.repository'
import { CONTENT_STATUS } from '../../shared/utils/status'
import { byOrder, invalidateContentCache } from './content.service'

/**
 * Pengelolaan konten oleh admin. Data tidak dihapus fisik: "hapus" = status DELETED (docs/04).
 * Setiap perubahan menghapus cache konten chat.
 */

const notDeleted = (record: { status: string }) => record.status !== CONTENT_STATUS.DELETED
const now = () => new Date().toISOString()

function notFound(label: string): never {
  throw createError({ statusCode: 404, statusMessage: `${label} tidak ditemukan.` })
}

/** Urutan berikutnya (paling akhir) di antara `records`. */
function nextOrder(records: { urutan: string }[]): string {
  return String(records.reduce((max, item) => Math.max(max, Number(item.urutan) || 0), 0) + 1)
}

/** Simpan urutan hasil seret-lepas: `ids` diberi urutan 1, 2, 3, ... (satu kali tulis). */
async function saveOrder(
  table: { updateMany: (changes: { id: string, patch: { urutan: string, updated_at: string } }[]) => Promise<number> },
  ids: string[],
) {
  const updatedAt = now()
  const count = await table.updateMany(ids.map((id, index) => ({ id, patch: { urutan: String(index + 1), updated_at: updatedAt } })))
  invalidateContentCache()
  return count
}

/* ---------------------------- Kategori ---------------------------- */

export type KategoriInput = { nama: string, deskripsi: string, ikon: string, urutan?: string, status: string }

export async function listKategori() {
  const [kategori, pertanyaan] = await Promise.all([kategoriTable.findAll(), pertanyaanTable.findAll()])

  return kategori.filter(notDeleted).sort(byOrder).map((item) => ({
    ...item,
    jumlah_pertanyaan: pertanyaan.filter((faq) => faq.kategori_id === item.kategori_id && notDeleted(faq)).length,
  }))
}

export async function createKategori(input: KategoriInput) {
  // Kategori baru ditaruh paling akhir.
  const urutan = input.urutan || nextOrder((await kategoriTable.findAll()).filter(notDeleted))

  const created = await kategoriTable.create({ ...input, urutan, created_at: now(), updated_at: now() })
  invalidateContentCache()
  return created
}

export async function updateKategori(id: string, input: Partial<KategoriInput>) {
  const updated = await kategoriTable.update(id, { ...input, updated_at: now() })
  if (!updated) notFound('Kategori')
  invalidateContentCache()
  return updated
}

export const reorderKategori = (ids: string[]) => saveOrder(kategoriTable, ids)

/* --------------------------- Pertanyaan --------------------------- */

export type PertanyaanInput = { kategori_id: string, pertanyaan: string, jawaban: string, urutan?: string, status: string }

/** Pertanyaan aktif/nonaktif dalam satu kategori (untuk urutan). */
async function pertanyaanInKategori(kategoriId: string) {
  return (await pertanyaanTable.findAll()).filter((item) => item.kategori_id === kategoriId && notDeleted(item))
}

export async function listPertanyaan() {
  return (await pertanyaanTable.findAll()).filter(notDeleted).sort(byOrder)
}

async function assertKategoriExists(kategoriId: string) {
  const [found] = await kategoriTable.findWhere((item) => item.kategori_id === kategoriId && notDeleted(item))
  if (!found) throw createError({ statusCode: 400, statusMessage: 'Kategori tidak ditemukan.' })
}

export async function createPertanyaan(input: PertanyaanInput) {
  await assertKategoriExists(input.kategori_id)
  // Pertanyaan baru ditaruh paling akhir di kategorinya.
  const urutan = input.urutan || nextOrder(await pertanyaanInKategori(input.kategori_id))
  const created = await pertanyaanTable.create({ ...input, urutan, created_at: now(), updated_at: now() })
  invalidateContentCache()
  return created
}

export async function updatePertanyaan(id: string, input: Partial<PertanyaanInput>) {
  const patch = { ...input }
  if (input.kategori_id) {
    await assertKategoriExists(input.kategori_id)
    // Pindah kategori → ditaruh paling akhir di kategori baru.
    const siblings = await pertanyaanInKategori(input.kategori_id)
    if (!patch.urutan && !siblings.some((item) => item.pertanyaan_id === id)) patch.urutan = nextOrder(siblings)
  }
  const updated = await pertanyaanTable.update(id, { ...patch, updated_at: now() })
  if (!updated) notFound('Pertanyaan')
  invalidateContentCache()
  return updated
}

export const reorderPertanyaan = (ids: string[]) => saveOrder(pertanyaanTable, ids)

/* --------------------------- Pengetahuan -------------------------- */

export type PengetahuanInput = { judul: string, isi: string, urutan?: string, status: string }

export async function listPengetahuan() {
  return (await pengetahuanTable.findAll()).filter(notDeleted).sort(byOrder)
}

export async function createPengetahuan(input: PengetahuanInput) {
  const urutan = input.urutan || nextOrder((await pengetahuanTable.findAll()).filter(notDeleted))
  const created = await pengetahuanTable.create({ ...input, urutan, created_at: now(), updated_at: now() })
  invalidateContentCache()
  return created
}

export async function updatePengetahuan(id: string, input: Partial<PengetahuanInput>) {
  const updated = await pengetahuanTable.update(id, { ...input, updated_at: now() })
  if (!updated) notFound('Pengetahuan')
  invalidateContentCache()
  return updated
}

export const reorderPengetahuan = (ids: string[]) => saveOrder(pengetahuanTable, ids)
