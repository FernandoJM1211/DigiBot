import { BOT_NAME } from '../../shared/utils/app-info'
import { normalize } from './faq-matcher.service'

/**
 * Lapis 1 deteksi sapaan (docs/08 K-15): pesan pendek yang SELURUH katanya sapaan, ucapan
 * terima kasih, atau persetujuan singkat dibalas langsung tanpa memanggil AI.
 * Sapaan lain yang lebih bervariasi ditangani AI dengan penanda [[BUKAN_PERTANYAAN]] (lapis 2).
 */

const GREETING_WORDS = [
  'halo', 'hallo', 'helo', 'hello', 'hai', 'hay', 'hi', 'hey', 'hei', 'hy',
  'pagi', 'siang', 'sore', 'malam', 'met', 'selamat', 'permisi', 'misi', 'salam', 'kenal',
]
const ISLAMIC_GREETING_WORDS = [
  'assalamualaikum', 'asalamualaikum', 'assalamualaikom', 'assalamu', 'asalamu', 'alaikum', 'alaikom',
  'aslm', 'askum', 'ass', 'wr', 'wb', 'warahmatullahi', 'wabarakatuh', 'warahmatullah', 'wabarakatu',
]
const THANKS_WORDS = [
  'terima', 'kasih', 'makasih', 'makasi', 'mksh', 'mks', 'trimakasih', 'terimakasih', 'trims', 'tks',
  'thanks', 'thank', 'thx', 'tq', 'ty', 'you', 'banyak', 'atas', 'bantuannya', 'infonya', 'informasinya',
]
const ACK_WORDS = [
  'ok', 'oke', 'okay', 'okey', 'okee', 'okeh', 'sip', 'siap', 'baik', 'mantap', 'mantab', 'mantul',
  'ya', 'iya', 'y', 'yup', 'yap', 'oh', 'o', 'noted', 'paham', 'mengerti', 'jelas', 'keren', 'good', 'nice',
]
/** Kata pelengkap yang boleh menyertai sapaan. */
const FILLER_WORDS = ['min', 'admin', 'kak', 'ka', 'kakak', 'pak', 'bu', 'mas', 'mba', 'mbak', 'bot', 'digibot', 'semua', 'sekali', 'ya', 'yaa', 'deh', 'dong', 'nih', 'sudah', 'udah']

const ALL_WORDS = new Set([...GREETING_WORDS, ...ISLAMIC_GREETING_WORDS, ...THANKS_WORDS, ...ACK_WORDS, ...FILLER_WORDS])
const MAX_WORDS = 8

const INVITE = 'Silakan pilih kategori di bawah atau langsung tulis pertanyaan Anda.'

/** Balasan siap pakai bila pesan hanya berisi sapaan; `null` bila pesan perlu dijawab seperti biasa. */
export function smallTalkReply(message: string): string | null {
  // "haloooo" → "halo", "makasihhh" → "makasih"
  const words = normalize(message).replace(/(\p{L})\1{2,}/gu, '$1').split(' ').filter(Boolean)
  if (words.length > MAX_WORDS || !words.every((word) => ALL_WORDS.has(word))) return null

  const has = (list: string[]) => words.some((word) => list.includes(word))

  if (has(THANKS_WORDS)) return `Sama-sama! 😊 Senang bisa membantu. Bila masih ada yang ingin ditanyakan, ${INVITE.charAt(0).toLowerCase()}${INVITE.slice(1)}`
  if (has(ISLAMIC_GREETING_WORDS)) return `Waalaikumsalam warahmatullahi wabarakatuh. 😊 Saya ${BOT_NAME}, siap membantu Anda. ${INVITE}`
  if (has(GREETING_WORDS)) return `Halo! 👋 Saya ${BOT_NAME}, siap membantu Anda. ${INVITE}`
  return `Baik! 😊 ${INVITE}`
}
