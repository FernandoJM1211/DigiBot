/**
 * Mengubah teks berformat sederhana (dari admin atau AI) menjadi HTML yang AMAN.
 *
 * Seluruh teks di-escape LEBIH DULU, baru kemudian pola yang diizinkan diubah menjadi tag:
 * - **tebal**
 * - daftar "- " / "* " / "• " dan "1. "
 * - tautan [teks](https://...) dan URL polos http(s)
 * - baris kosong = paragraf baru, baris baru = <br>
 * Tidak ada HTML dari input yang lolos, sehingga aman dipakai dengan v-html.
 */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const LINK_ATTRS = 'target="_blank" rel="noopener noreferrer"'

function formatInline(escaped: string): string {
  return escaped
    // [teks](https://...)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label: string, url: string) => `<a href="${url}" ${LINK_ATTRS}>${label}</a>`)
    // URL polos (tidak didahului tanda kutip atau ">", agar tautan di atas tidak diproses dua kali)
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (_, before: string, url: string) => `${before}<a href="${url}" ${LINK_ATTRS}>${url}</a>`)
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
}

const BULLET = /^\s*[-*•]\s+(.*)$/
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/

export function formatMessage(text: string): string {
  const lines = escapeHtml(text.replace(/\r\n/g, '\n').trim()).split('\n')
  const html: string[] = []
  let paragraph: string[] = []
  // `as` agar TypeScript tidak menyempitkan tipe menjadi `null` (diubah di dalam closure).
  let list = null as { type: 'ul' | 'ol', items: string[] } | null

  const flushParagraph = () => {
    if (paragraph.length > 0) html.push(`<p>${paragraph.map(formatInline).join('<br>')}</p>`)
    paragraph = []
  }
  const flushList = () => {
    if (list) html.push(`<${list.type}>${list.items.map((item) => `<li>${formatInline(item)}</li>`).join('')}</${list.type}>`)
    list = null
  }

  for (const line of lines) {
    const bullet = line.match(BULLET)
    const numbered = bullet ? null : line.match(NUMBERED)
    const item = bullet?.[1] ?? numbered?.[1]

    if (item !== undefined) {
      const type = bullet ? 'ul' : 'ol'
      flushParagraph()
      if (list?.type !== type) flushList()
      list ??= { type, items: [] }
      list.items.push(item)
    } else if (line.trim() === '') {
      flushParagraph()
      flushList()
    } else {
      flushList()
      paragraph.push(line)
    }
  }

  flushParagraph()
  flushList()

  return html.join('')
}

/** Teks polos tanpa penanda format (untuk ringkasan/tooltip). */
export function plainText(text: string): string {
  return text.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
}
