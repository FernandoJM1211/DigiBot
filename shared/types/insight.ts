/** Rangkuman AI (insight) untuk panel admin (K-27). Semua teks ditampilkan sebagai teks biasa. */

export const INSIGHT_TOPIC_STATUS = ['BELUM', 'SEBAGIAN', 'TERJAWAB'] as const
export type InsightTopicStatus = (typeof INSIGHT_TOPIC_STATUS)[number]

export const INSIGHT_SUGGESTION_KIND = ['KATEGORI_BARU', 'PERTANYAAN_SIAP_PAKAI', 'PENGETAHUAN_AI', 'PERBAIKI_JAWABAN'] as const
export type InsightSuggestionKind = (typeof INSIGHT_SUGGESTION_KIND)[number]

/** Rangkuman pertanyaan bebas peserta (halaman Statistik). */
export type StatistikInsight = {
  ringkasan: string
  topik: { judul: string, jumlah: number, status: InsightTopicStatus, contoh: string[] }[]
  usulan: { jenis: InsightSuggestionKind, judul: string, alasan: string }[]
}

/** Rangkuman masukan peserta (halaman Masukan). */
export type MasukanInsight = {
  ringkasan: string
  tema: { judul: string, jumlah: number, contoh: string[] }[]
  usulan: { judul: string, alasan: string }[]
}

export type InsightKind = 'statistik' | 'masukan'

/** Respons API insight. `hasil` null bila belum pernah dirangkum. */
export type InsightResponse<T = StatistikInsight | MasukanInsight> = {
  hasil: T | null
  /** Jumlah data (pertanyaan/masukan) yang tersedia sekarang. */
  jumlahData: number
  /** Jumlah data yang dipakai saat rangkuman terakhir dibuat. */
  jumlahDirangkum: number
  model: string
  diperbarui: string
  /** true bila rangkuman perlu dibuat/diperbarui otomatis (belum ada, atau > 6 jam dan ada data baru). */
  perluDiperbarui: boolean
  /** Sisa waktu (ms) sebelum tombol Rangkum boleh dipakai lagi; 0 = boleh. */
  tungguMs: number
}
