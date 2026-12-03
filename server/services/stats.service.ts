import { findAllLogs } from '../repositories/log-chat.repository'
import { kategoriTable } from '../repositories/kategori.repository'
import { pertanyaanTable } from '../repositories/pertanyaan.repository'
import { CHAT_KIND, CHAT_STATUS, FEEDBACK, MODEL_FAQ_MATCH } from '../../shared/utils/status'

/** Alasan pertanyaan masuk tabel "Perlu Perhatian" (docs/08 K-16). */
export const ATTENTION_REASON = {
  TIDAK_ADA_DI_BAHAN: 'TIDAK_ADA_DI_BAHAN',
  KUOTA_EROR: 'KUOTA_EROR',
  TIDAK_MEMBANTU: 'TIDAK_MEMBANTU',
  FAQ_TIDAK_SESUAI: 'FAQ_TIDAK_SESUAI',
} as const
export type AttentionReason = (typeof ATTENTION_REASON)[keyof typeof ATTENTION_REASON]

/** Status lama (sebelum K-16) yang juga berarti "bukan pertanyaan". */
const LEGACY_NOT_A_QUESTION = 'SAPAAN'

/** Zona waktu pengelompokan harian. */
const TIME_ZONE = 'Asia/Jakarta'
const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })

export type StatsResult = Awaited<ReturnType<typeof getStats>>

/** Statistik log chat untuk `days` hari terakhir (termasuk hari ini). */
export async function getStats(days: number) {
  const [logs, kategori, pertanyaan] = await Promise.all([
    findAllLogs(),
    kategoriTable.findAll(),
    pertanyaanTable.findAll(),
  ])

  // Rentang hari (zona Jakarta), dari yang terlama ke hari ini.
  const dayList: string[] = []
  for (let offset = days - 1; offset >= 0; offset--) {
    dayList.push(dayKey.format(new Date(Date.now() - offset * 86_400_000)))
  }
  const firstDay = dayList[0] ?? ''

  const allInRange = logs.filter((log) => {
    const time = Date.parse(log.created_at)
    return Number.isFinite(time) && dayKey.format(new Date(time)) >= firstDay
  })
  // Sapaan/terima kasih bukan pertanyaan: tidak dihitung di statistik pertanyaan (docs/08 K-15).
  const inRange = allInRange.filter((log) => log.status !== CHAT_STATUS.BUKAN_PERTANYAAN && log.status !== LEGACY_NOT_A_QUESTION)

  const count = (predicate: (log: (typeof inRange)[number]) => boolean) => inRange.filter(predicate).length

  const perHari = dayList.map((tanggal) => {
    const items = inRange.filter((log) => dayKey.format(new Date(log.created_at)) === tanggal)
    return {
      tanggal,
      faq: items.filter((log) => log.jenis === CHAT_KIND.FAQ).length,
      bebas: items.filter((log) => log.jenis === CHAT_KIND.BEBAS).length,
    }
  })

  const kategoriName = new Map(kategori.map((item) => [item.kategori_id, item.nama]))
  const pertanyaanById = new Map(pertanyaan.map((item) => [item.pertanyaan_id, item]))

  // Pertanyaan siap pakai yang paling sering dipilih (termasuk pertanyaan bebas yang cocok dengan FAQ).
  const faqCount = new Map<string, number>()
  const faqFeedback = new Map<string, { suka: number, tidak: number }>()
  for (const log of inRange) {
    if (!log.pertanyaan_id) continue
    faqCount.set(log.pertanyaan_id, (faqCount.get(log.pertanyaan_id) ?? 0) + 1)
    const feedback = faqFeedback.get(log.pertanyaan_id) ?? { suka: 0, tidak: 0 }
    if (log.feedback === FEEDBACK.SUKA) feedback.suka++
    if (log.feedback === FEEDBACK.TIDAK) feedback.tidak++
    faqFeedback.set(log.pertanyaan_id, feedback)
  }

  const pertanyaanTeratas = [...faqCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([id, jumlah]) => {
      const item = pertanyaanById.get(id)
      return {
        id,
        pertanyaan: item?.pertanyaan ?? '(pertanyaan sudah dihapus)',
        kategori: kategoriName.get(item?.kategori_id ?? '') ?? '-',
        jumlah,
        ...(faqFeedback.get(id) ?? { suka: 0, tidak: 0 }),
      }
    })

  const kategoriCount = new Map<string, number>()
  for (const log of inRange) {
    if (log.kategori_id) kategoriCount.set(log.kategori_id, (kategoriCount.get(log.kategori_id) ?? 0) + 1)
  }

  const kategoriTeratas = [...kategoriCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, jumlah]) => ({ id, nama: kategoriName.get(id) ?? '(kategori sudah dihapus)', jumlah }))

  // Pertanyaan bebas yang tidak terjawab / dinilai tidak membantu → bahan menambah FAQ & pengetahuan.
  const perluPerhatian = inRange
    .filter((log) => log.jenis === CHAT_KIND.BEBAS
      && (log.status !== CHAT_STATUS.TERJAWAB || log.feedback === FEEDBACK.TIDAK))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    // Batas 500 terbaru; tabel admin memakai paginasi (K-26).
    .slice(0, 500)
    .map((log) => {
      const alasan: AttentionReason = log.status === CHAT_STATUS.DIALIHKAN
        ? ATTENTION_REASON.TIDAK_ADA_DI_BAHAN
        : log.status === CHAT_STATUS.GAGAL
          ? ATTENTION_REASON.KUOTA_EROR
          : log.model === MODEL_FAQ_MATCH ? ATTENTION_REASON.FAQ_TIDAK_SESUAI : ATTENTION_REASON.TIDAK_MEMBANTU
      return { id: log.log_id, pertanyaan: log.pertanyaan, alasan, created_at: log.created_at }
    })

  const modelCount = new Map<string, number>()
  for (const log of allInRange) {
    if (log.jenis === CHAT_KIND.BEBAS) modelCount.set(log.model || '-', (modelCount.get(log.model || '-') ?? 0) + 1)
  }

  return {
    hari: days,
    ringkasan: {
      total: inRange.length,
      pengguna: new Set(allInRange.map((log) => log.sesi_id).filter(Boolean)).size,
      faq: count((log) => log.jenis === CHAT_KIND.FAQ),
      bebas: count((log) => log.jenis === CHAT_KIND.BEBAS),
      // Pertanyaan ketikan yang terjawab selain lewat pencocokan FAQ = dijawab model Gemini atau jawaban AI tersimpan.
      dijawabAi: count((log) => log.jenis === CHAT_KIND.BEBAS && log.status === CHAT_STATUS.TERJAWAB && log.model !== MODEL_FAQ_MATCH),
      tidakBisaDijawab: count((log) => log.status === CHAT_STATUS.DIALIHKAN || log.status === CHAT_STATUS.GAGAL),
      suka: count((log) => log.feedback === FEEDBACK.SUKA),
      tidakSuka: count((log) => log.feedback === FEEDBACK.TIDAK),
    },
    perHari,
    pertanyaanTeratas,
    kategoriTeratas,
    perluPerhatian,
    pemakaianModel: [...modelCount.entries()].sort((a, b) => b[1] - a[1]).map(([model, jumlah]) => ({ model, jumlah })),
  }
}
