import { getManySheetValues } from '../utils/google-sheets'
import { kategoriTable, type KategoriRecord } from '../repositories/kategori.repository'
import { pertanyaanTable, type PertanyaanRecord } from '../repositories/pertanyaan.repository'
import { pengetahuanTable, type PengetahuanRecord } from '../repositories/pengetahuan.repository'
import { CONTENT_STATUS } from '../../shared/utils/status'
import type { ChatMenuCategory } from '../../shared/types/chat'

/**
 * Konten chat yang AKTIF (kategori, pertanyaan, pengetahuan), dibaca sekaligus dengan satu
 * request batchGet lalu di-cache CONTENT_CACHE_TTL_MS. Perubahan dari panel admin langsung
 * menghapus cache di instance yang sama; instance lain menyusul paling lama sesuai TTL.
 */
const CONTENT_CACHE_TTL_MS = 60_000

export type ChatContent = {
  kategori: KategoriRecord[]
  pertanyaan: PertanyaanRecord[]
  pengetahuan: PengetahuanRecord[]
  /** Berubah setiap konten dimuat ulang; dipakai sebagai kunci cache jawaban AI. */
  version: number
}

let cache: { expiresAt: number, promise: Promise<ChatContent> } | null = null

export function byOrder<T extends { urutan: string }>(a: T, b: T): number {
  const orderA = a.urutan === '' ? Number.MAX_SAFE_INTEGER : Number(a.urutan)
  const orderB = b.urutan === '' ? Number.MAX_SAFE_INTEGER : Number(b.urutan)
  return orderA - orderB
}

async function loadContent(): Promise<ChatContent> {
  const sheets = await getManySheetValues([kategoriTable.sheetName, pertanyaanTable.sheetName, pengetahuanTable.sheetName])
  const isActive = (record: { status: string }) => record.status === CONTENT_STATUS.ACTIVE

  const kategori = kategoriTable.parse(sheets.kategori ?? []).filter(isActive).sort(byOrder)
  const activeCategoryIds = new Set(kategori.map((item) => item.kategori_id))

  return {
    kategori,
    pertanyaan: pertanyaanTable.parse(sheets.pertanyaan ?? [])
      .filter((item) => isActive(item) && activeCategoryIds.has(item.kategori_id))
      .sort(byOrder),
    pengetahuan: pengetahuanTable.parse(sheets.pengetahuan ?? []).filter(isActive).sort(byOrder),
    version: Date.now(),
  }
}

export async function getChatContent(): Promise<ChatContent> {
  if (cache && cache.expiresAt > Date.now()) return cache.promise

  const entry = { expiresAt: Date.now() + CONTENT_CACHE_TTL_MS, promise: loadContent() }
  cache = entry

  try {
    return await entry.promise
  } catch (error) {
    if (cache === entry) cache = null
    console.error('[content] Gagal memuat konten chat:', error)
    throw createError({ statusCode: 503, statusMessage: 'Data chatbot belum dapat dimuat. Silakan coba lagi.' })
  }
}

export function invalidateContentCache() {
  cache = null
}

/** Menu publik: kategori + daftar pertanyaan (tanpa jawaban). Kategori tanpa pertanyaan disembunyikan. */
export async function getChatMenu(): Promise<ChatMenuCategory[]> {
  const content = await getChatContent()

  return content.kategori
    .map((kategori) => ({
      id: kategori.kategori_id,
      nama: kategori.nama,
      deskripsi: kategori.deskripsi,
      ikon: kategori.ikon || 'i-lucide-message-circle-question',
      pertanyaan: content.pertanyaan
        .filter((item) => item.kategori_id === kategori.kategori_id)
        .map((item) => ({ id: item.pertanyaan_id, pertanyaan: item.pertanyaan })),
    }))
    .filter((kategori) => kategori.pertanyaan.length > 0)
}

/** Bahan bacaan AI: semua FAQ aktif + pengetahuan aktif, dalam teks polos. */
export function buildKnowledgeText(content: ChatContent): string {
  const parts: string[] = []

  for (const kategori of content.kategori) {
    const items = content.pertanyaan.filter((item) => item.kategori_id === kategori.kategori_id)
    if (items.length === 0) continue

    parts.push(`### FAQ kategori: ${kategori.nama}`)
    for (const item of items) {
      parts.push(`T: ${item.pertanyaan}\nJ: ${item.jawaban}`)
    }
  }

  for (const item of content.pengetahuan) {
    parts.push(`### ${item.judul}\n${item.isi}`)
  }

  return parts.join('\n\n')
}
