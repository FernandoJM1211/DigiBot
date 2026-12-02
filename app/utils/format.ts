const dateTimeFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
const shortDayFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })
const longDayFormat = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const numberFormat = new Intl.NumberFormat('id-ID')

/** `13 Nov 2026, 09.30` (zona waktu browser). */
export function formatDateTime(iso: string): string {
  const time = Date.parse(iso)
  return Number.isFinite(time) ? dateTimeFormat.format(time) : '-'
}

/** Tanggal `YYYY-MM-DD` → `13 Nov`. */
export function formatShortDay(day: string): string {
  return shortDayFormat.format(new Date(`${day}T00:00:00`))
}

/** Tanggal `YYYY-MM-DD` → `Jumat, 13 November 2026`. */
export function formatLongDay(day: string): string {
  return longDayFormat.format(new Date(`${day}T00:00:00`))
}

export function formatNumber(value: number): string {
  return numberFormat.format(value)
}

/** Persentase bulat; `-` bila pembagi nol. */
export function formatPercent(part: number, total: number): string {
  return total > 0 ? `${Math.round((part / total) * 100)}%` : '-'
}
