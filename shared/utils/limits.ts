/** Batas panjang input (dipakai frontend untuk counter dan server untuk validasi). */
export const LIMITS = {
  pertanyaanBebas: 500,
  kategoriNama: 80,
  kategoriDeskripsi: 200,
  faqPertanyaan: 200,
  faqJawaban: 5_000,
  pengetahuanJudul: 150,
  /** Batas satu sel Google Sheets ±50.000 karakter. */
  pengetahuanIsi: 45_000,
} as const
