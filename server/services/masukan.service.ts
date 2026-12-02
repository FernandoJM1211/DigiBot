import { appendMasukan, generateMasukanId, masukanTable, type MasukanRecord } from '../repositories/masukan.repository'
import { MASUKAN_STATUS, type MasukanRating, type MasukanStatus } from '../../shared/utils/status'

/** Menyimpan masukan peserta (status BARU). */
export async function submitMasukan(input: { pesan: string, penilaian: MasukanRating | '' }): Promise<void> {
  const now = new Date().toISOString()
  await appendMasukan({
    masukan_id: generateMasukanId(),
    pesan: input.pesan,
    penilaian: input.penilaian,
    status: MASUKAN_STATUS.BARU,
    created_at: now,
    updated_at: now,
  })
}

/** Semua masukan, terbaru di atas. */
export async function listMasukan(): Promise<MasukanRecord[]> {
  const records = await masukanTable.findAll()
  return records.sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function countMasukanBaru(): Promise<number> {
  return (await masukanTable.findWhere((record) => record.status === MASUKAN_STATUS.BARU)).length
}

export async function setMasukanStatus(id: string, status: MasukanStatus): Promise<MasukanRecord> {
  const updated = await masukanTable.update(id, { status, updated_at: new Date().toISOString() })
  if (!updated) throw createError({ statusCode: 404, statusMessage: 'Masukan tidak ditemukan.' })
  return updated
}
