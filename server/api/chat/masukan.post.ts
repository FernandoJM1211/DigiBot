import { submitMasukan } from '../../services/masukan.service'
import { LIMITS } from '../../../shared/utils/limits'
import { MASUKAN_RATINGS } from '../../../shared/utils/status'

const RATING_VALUES = MASUKAN_RATINGS.map((rating) => rating.value)
const THANKS = 'Terima kasih atas masukan Anda.'

/** Publik: masukan/pendapat peserta tentang DigiBot (K-23). Tidak menyimpan IP maupun data pribadi. */
export default defineEventHandler(async (event) => {
  const ip = getClientIp(event)
  assertRateLimit(`masukan:${ip}`, 3, 3_600_000, 'Anda sudah mengirim beberapa masukan. Silakan coba lagi nanti.')
  assertRateLimit(`masukan-day:${ip}`, 10, 86_400_000, 'Batas pengiriman masukan hari ini sudah tercapai. Terima kasih!')

  const body = await readBody<{ pesan?: unknown, penilaian?: unknown, website?: unknown }>(event)

  // Jebakan bot: kolom `website` tersembunyi dari manusia. Bila terisi → anggap berhasil, tidak disimpan.
  if (typeof body?.website === 'string' && body.website.trim()) {
    return { success: true, message: THANKS }
  }

  const pesan = requireText(body?.pesan, 'Pesan', LIMITS.masukanPesan)
  const penilaian = body?.penilaian === undefined || body?.penilaian === null || body?.penilaian === ''
    ? ''
    : requireOneOf(body.penilaian, RATING_VALUES, 'Penilaian')

  await submitMasukan({ pesan, penilaian })

  return { success: true, message: THANKS }
})
