/** Identitas bot & unit. Ubah di sini bila nama/kontak berganti. */
export const BOT_NAME = 'DigiBot'
export const ORG_NAME = 'Direktorat Teknologi dan Digitalisasi Pembelajaran'
export const BOT_TAGLINE = `Asisten Virtual ${ORG_NAME}`

/** Nomor WhatsApp admin (format internasional tanpa +) untuk pertanyaan yang tidak terjawab. */
export const WHATSAPP_NUMBER = '6287782214464'
export const WHATSAPP_DISPLAY = '+62 877-8221-4464'

export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}
