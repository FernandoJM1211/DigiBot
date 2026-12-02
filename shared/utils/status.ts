/** Status konten (kategori, pertanyaan, pengetahuan). Data tidak dihapus fisik (docs/04). */
export const CONTENT_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  DELETED: 'DELETED',
} as const
export type ContentStatus = (typeof CONTENT_STATUS)[keyof typeof CONTENT_STATUS]

export const CONTENT_STATUS_LABEL: Record<ContentStatus, string> = {
  ACTIVE: 'Aktif',
  INACTIVE: 'Nonaktif',
  DELETED: 'Dihapus',
}

/** Status akun admin. */
export const ADMIN_STATUS = {
  ACTIVE: 'ACTIVE',
  DISABLED: 'DISABLED',
} as const

/** Jenis pertanyaan di log chat. */
export const CHAT_KIND = {
  /** Peserta memilih card pertanyaan siap pakai. */
  FAQ: 'FAQ',
  /** Peserta mengetik pertanyaan sendiri. */
  BEBAS: 'BEBAS',
} as const
export type ChatKind = (typeof CHAT_KIND)[keyof typeof CHAT_KIND]

export const CHAT_KIND_LABEL: Record<ChatKind, string> = {
  FAQ: 'Pilihan',
  BEBAS: 'Bebas',
}

/** Hasil jawaban di log chat. */
export const CHAT_STATUS = {
  /** Dijawab (dari FAQ atau AI). */
  TERJAWAB: 'TERJAWAB',
  /** AI tidak menemukan jawaban di bahan pengetahuan → diarahkan ke WhatsApp. */
  DIALIHKAN: 'DIALIHKAN',
  /** Semua model gagal / kuota habis → diarahkan ke WhatsApp. */
  GAGAL: 'GAGAL',
  /** Bukan pertanyaan (sapaan, terima kasih, "oke", basa-basi): tanpa 👍/👎, tidak dihitung di statistik pertanyaan. */
  BUKAN_PERTANYAAN: 'BUKAN_PERTANYAAN',
} as const
export type ChatStatus = (typeof CHAT_STATUS)[keyof typeof CHAT_STATUS]

export const CHAT_STATUS_LABEL: Record<ChatStatus, string> = {
  TERJAWAB: 'Terjawab',
  DIALIHKAN: 'Tidak ada di bahan',
  GAGAL: 'Kuota/eror',
  BUKAN_PERTANYAAN: 'Bukan pertanyaan',
}

/** Penilaian peserta atas jawaban. */
export const FEEDBACK = {
  SUKA: 'SUKA',
  TIDAK: 'TIDAK',
} as const
export type Feedback = (typeof FEEDBACK)[keyof typeof FEEDBACK]

/** Nilai kolom `model` di log bila jawaban tidak berasal dari AI. */
export const MODEL_FAQ = 'faq'
export const MODEL_FAQ_MATCH = 'faq-cocok'
export const MODEL_CACHE = 'cache'
/** Pesan bukan pertanyaan yang dibalas server tanpa memanggil AI. */
export const MODEL_OTOMATIS = 'otomatis'
export const MODEL_ALL_FAILED = 'semua-gagal'

/** Nama sumber jawaban (kolom `model` di log) yang mudah dipahami admin. */
export function modelLabel(model: string): string {
  switch (model) {
    case MODEL_FAQ: return 'Card pertanyaan'
    case MODEL_FAQ_MATCH: return 'Cocok dengan FAQ'
    case MODEL_CACHE: return 'Jawaban tersimpan'
    case MODEL_OTOMATIS:
    case 'sapaan': return 'Balasan otomatis (bukan pertanyaan)'
    case MODEL_ALL_FAILED: return 'Gagal (kuota/eror)'
  }
  const gemini = /^gemini-([\d.]+)-(.+)$/i.exec(model)
  if (!gemini) return model
  const variant = (gemini[2] ?? '').split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('-')
  return `AI · Gemini ${gemini[1]} ${variant}`
}

/* ------------------------------ masukan (K-23) ------------------------------ */

/** Status masukan peserta di panel admin. */
export const MASUKAN_STATUS = {
  BARU: 'BARU',
  DIBACA: 'DIBACA',
  ARSIP: 'ARSIP',
} as const
export type MasukanStatus = (typeof MASUKAN_STATUS)[keyof typeof MASUKAN_STATUS]

export const MASUKAN_STATUS_LABEL: Record<MasukanStatus, string> = {
  BARU: 'Baru',
  DIBACA: 'Dibaca',
  ARSIP: 'Arsip',
}

/** Penilaian emoji pada form masukan (opsional). Nilai disimpan sebagai '1'–'4'. */
export const MASUKAN_RATINGS = [
  { value: '1', emoji: '😞', label: 'Kecewa' },
  { value: '2', emoji: '😐', label: 'Biasa' },
  { value: '3', emoji: '🙂', label: 'Puas' },
  { value: '4', emoji: '😃', label: 'Sangat puas' },
] as const
export type MasukanRating = (typeof MASUKAN_RATINGS)[number]['value']
