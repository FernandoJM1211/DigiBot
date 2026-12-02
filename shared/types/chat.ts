/** Data menu chat (publik, tanpa jawaban). */
export type ChatMenuQuestion = {
  id: string
  pertanyaan: string
}

export type ChatMenuCategory = {
  id: string
  nama: string
  deskripsi: string
  ikon: string
  pertanyaan: ChatMenuQuestion[]
}

/** Satu giliran riwayat yang dikirim ke AI sebagai memori singkat. */
export type ChatHistoryTurn = {
  role: 'user' | 'model'
  text: string
}

/**
 * Hasil pertanyaan ketikan peserta (docs/08 K-11):
 * - `faq`   : sangat mirip satu FAQ → jawaban FAQ + konfirmasi "Apakah sesuai?"
 * - `saran` : mirip beberapa FAQ → peserta memilih, atau minta dijawab AI
 * - `ai`    : jawaban AI (atau arahan ke WhatsApp)
 */
export type ChatAskResult =
  | ({ tipe: 'faq', pertanyaanFaq: string, kategoriId: string } & ChatAnswer)
  | { tipe: 'saran', saran: { id: string, pertanyaan: string, kategoriId: string }[] }
  | ({ tipe: 'ai' } & ChatAnswer)

/** Respons jawaban (FAQ maupun pertanyaan bebas). */
export type ChatAnswer = {
  jawaban: string
  /** Tampilkan tombol WhatsApp di bawah jawaban. */
  tampilkanWa: boolean
  /** Pesan peserta bukan pertanyaan (sapaan/terima kasih/"oke") → tanpa 👍/👎 dan tidak masuk memori AI. */
  bukanPertanyaan: boolean
  /** Untuk feedback 👍/👎; kosong bila log gagal disimpan. */
  logId: string
  logRef: string
}
