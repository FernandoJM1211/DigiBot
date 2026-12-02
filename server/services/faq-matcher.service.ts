import type { ChatContent } from './content.service'

/**
 * Pencocokan pertanyaan ketikan peserta dengan pertanyaan siap pakai (FAQ), tanpa AI (docs/08 K-11).
 *
 * Langkah:
 * 1. Normalisasi: huruf kecil, buang tanda baca, kata umum (stopword) dibuang.
 * 2. Sinonim disatukan (absensi/presensi/kehadiran → absen, dst.).
 * 3. Stemming ringan Bahasa Indonesia (mendapatkan → dapat) — diterapkan sama ke kedua sisi.
 * 4. Kata dicocokkan dengan toleransi salah ketik (kemiripan Levenshtein ≥ 0,8).
 * 5. Skor = "soft Dice" berbobot IDF: kata yang jarang muncul di FAQ (mis. "absen") lebih menentukan
 *    daripada kata yang ada di banyak FAQ (mis. "vpl"). Nilai 0–1.
 */

/** Skor minimal untuk langsung menampilkan jawaban FAQ (tetap dengan konfirmasi peserta). */
export const DIRECT_THRESHOLD = 0.6
/** Skor minimal untuk ditawarkan sebagai saran "Apakah maksud Anda ...". */
export const SUGGEST_THRESHOLD = 0.42
/** Jawaban langsung hanya bila kandidat teratas unggul jelas dari kandidat kedua. */
const DIRECT_MARGIN = 0.1
const MAX_SUGGESTIONS = 3
const TYPO_SIMILARITY = 0.8

const STOPWORDS = new Set([
  'apa', 'apakah', 'bagaimana', 'gimana', 'gmn', 'bgmn', 'cara', 'caranya', 'saya', 'aku', 'sy', 'kami', 'kita',
  'yang', 'yg', 'di', 'ke', 'dari', 'dr', 'untuk', 'utk', 'buat', 'dan', 'atau', 'dengan', 'dgn', 'ini', 'itu',
  'bisa', 'bs', 'mau', 'ingin', 'pengen', 'ya', 'kah', 'nya', 'min', 'mimin', 'admin', 'kak', 'pak', 'bu', 'mas',
  'mbak', 'mohon', 'tolong', 'izin', 'ijin', 'tanya', 'bertanya', 'nanya', 'dong', 'deh', 'sih', 'nih', 'kok',
  'kalau', 'kalo', 'klo', 'jika', 'apabila', 'ada', 'adakah', 'sudah', 'udah', 'udh', 'sdh', 'belum', 'blm',
  'harus', 'perlu', 'akan', 'agar', 'supaya', 'pada', 'dalam', 'oleh', 'juga', 'lagi', 'saja', 'aja', 'kenapa',
  'mengapa', 'kapan', 'dimana', 'mana', 'berapa', 'siapa', 'halo', 'hai', 'selamat', 'pagi', 'siang', 'sore',
  'malam', 'terima', 'kasih', 'makasih', 'the', 'is', 'how', 'to',
])

/** Kata dengan arti sama → satu bentuk. Tambahkan bila perlu. */
const SYNONYMS: Record<string, string> = {
  absensi: 'absen', presensi: 'absen', kehadiran: 'absen', hadir: 'absen',
  sertif: 'sertifikat', esertifikat: 'sertifikat', serti: 'sertifikat', piagam: 'sertifikat',
  password: 'sandi', pass: 'sandi', pw: 'sandi', katasandi: 'sandi', pin: 'sandi',
  login: 'masuk', signin: 'masuk',
  akun: 'akun', account: 'akun', user: 'akun', username: 'akun',
  unduh: 'unduh', download: 'unduh', donlod: 'unduh',
  daftar: 'daftar', registrasi: 'daftar', register: 'daftar', regis: 'daftar',
  jadwal: 'jadwal', schedule: 'jadwal', agenda: 'jadwal',
  gagal: 'gagal', error: 'gagal', eror: 'gagal', galat: 'gagal', gabisa: 'gagal',
  link: 'tautan', url: 'tautan', tautan: 'tautan',
  tidak: 'tidak', tdk: 'tidak', gak: 'tidak', ga: 'tidak', nggak: 'tidak', enggak: 'tidak', engga: 'tidak',
}

/** Bentuk dasar sinonim tidak di-stem (mis. "sertifikat" tidak menjadi "rtifikat"). */
const CANONICAL = new Set(Object.values(SYNONYMS))

/** Stemming ringan: buang partikel, akhiran, lalu awalan umum. Sisa kata minimal 4 huruf. */
function stem(word: string): string {
  let result = word

  for (const particle of ['lah', 'kah', 'pun', 'nya']) {
    if (result.length > particle.length + 3 && result.endsWith(particle)) {
      result = result.slice(0, -particle.length)
      break
    }
  }
  if (CANONICAL.has(result)) return result

  for (const suffix of ['kan', 'an', 'i']) {
    if (result.length > suffix.length + 3 && result.endsWith(suffix)) {
      result = result.slice(0, -suffix.length)
      break
    }
  }
  if (CANONICAL.has(result)) return result

  // Awalan se-/ke- tidak dibuang: lebih sering merusak kata dasar (sertifikat, kelas) daripada membantu.
  for (const prefix of ['meng', 'meny', 'mem', 'men', 'me', 'peng', 'peny', 'pem', 'pen', 'pe', 'ber', 'ter', 'di']) {
    if (result.length > prefix.length + 3 && result.startsWith(prefix)) {
      result = result.slice(prefix.length)
      break
    }
  }

  return result
}

export function normalize(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
}

/** Teks → daftar token unik (sudah disinonimkan & di-stem). */
export function tokenize(text: string): string[] {
  const tokens = new Set<string>()

  for (const raw of normalize(text).split(' ')) {
    if (raw.length < 2 || STOPWORDS.has(raw)) continue
    // Sinonim → stem → sinonim lagi, agar bentuk apa pun berakhir di token yang sama.
    const base = SYNONYMS[raw] ?? raw
    const stemmed = CANONICAL.has(base) ? base : stem(base)
    tokens.add(SYNONYMS[stemmed] ?? stemmed)
  }

  return [...tokens]
}

/** Kemiripan dua kata 0–1 (1 = sama persis). Toleransi salah ketik hanya untuk kata ≥ 4 huruf. */
function wordSimilarity(a: string, b: string): number {
  if (a === b) return 1
  if (a.length < 4 || b.length < 4) return 0
  // Satu kata awalan dari yang lain (mis. "sertifikat" vs "sertifikatnya" yang lolos stemming).
  if ((a.startsWith(b) || b.startsWith(a)) && Math.min(a.length, b.length) >= 5) return 0.9

  const distance = levenshtein(a, b)
  const similarity = 1 - distance / Math.max(a.length, b.length)
  return similarity >= TYPO_SIMILARITY ? similarity : 0
}

function levenshtein(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)

  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(current[j - 1]! + 1, previous[j]! + 1, previous[j - 1]! + cost)
    }
    previous = current
  }

  return previous[b.length]!
}

type IndexedFaq = { item: ChatContent['pertanyaan'][number], tokens: string[] }
type FaqIndex = { version: number, faqs: IndexedFaq[], idf: (token: string) => number }

let cachedIndex: FaqIndex | null = null

function buildIndex(content: ChatContent): FaqIndex {
  if (cachedIndex?.version === content.version) return cachedIndex

  const faqs = content.pertanyaan.map((item) => ({ item, tokens: tokenize(item.pertanyaan) }))
  const documentFrequency = new Map<string, number>()
  for (const faq of faqs) {
    for (const token of faq.tokens) documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1)
  }

  const total = faqs.length
  // Kata yang tidak ada di FAQ mana pun mendapat bobot tertinggi (informatif, dan menurunkan skor bila tak cocok).
  const idf = (token: string) => Math.log(1 + (total + 1) / ((documentFrequency.get(token) ?? 0) + 1))

  cachedIndex = { version: content.version, faqs, idf }
  return cachedIndex
}

/** Kecocokan terbaik `token` di antara `candidates` (0–1). */
function bestMatch(token: string, candidates: string[]): number {
  let best = 0
  for (const candidate of candidates) {
    best = Math.max(best, wordSimilarity(token, candidate))
    if (best === 1) break
  }
  return best
}

export function scoreTokens(query: string[], faq: string[], idf: (token: string) => number): number {
  if (query.length === 0 || faq.length === 0) return 0

  let matched = 0
  let total = 0

  for (const token of query) {
    const weight = idf(token)
    matched += weight * bestMatch(token, faq)
    total += weight
  }
  for (const token of faq) {
    const weight = idf(token)
    matched += weight * bestMatch(token, query)
    total += weight
  }

  return total > 0 ? matched / total : 0
}

export type FaqMatch = {
  item: ChatContent['pertanyaan'][number]
  score: number
}

export type FaqMatchResult =
  | { type: 'direct', match: FaqMatch }
  | { type: 'suggest', matches: FaqMatch[] }
  | { type: 'none' }

export function matchFaq(question: string, content: ChatContent): FaqMatchResult {
  const query = tokenize(question)
  if (query.length === 0) return { type: 'none' }

  const index = buildIndex(content)

  const ranked = index.faqs
    .map((faq) => ({ item: faq.item, score: scoreTokens(query, faq.tokens, index.idf) }))
    .filter((match) => match.score >= SUGGEST_THRESHOLD)
    .sort((a, b) => b.score - a.score)

  const [top, second] = ranked
  if (!top) return { type: 'none' }

  if (top.score >= DIRECT_THRESHOLD && (!second || top.score - second.score >= DIRECT_MARGIN)) {
    return { type: 'direct', match: top }
  }

  return { type: 'suggest', matches: ranked.slice(0, MAX_SUGGESTIONS) }
}
