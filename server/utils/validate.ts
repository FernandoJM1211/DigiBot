/** Helper validasi input. Nilai dari `readBody` diperlakukan `unknown` sampai dicek. */

export function requireText(value: unknown, label: string, maxLength: number, options: { allowEmpty?: boolean } = {}): string {
  if (value === undefined || value === null) value = ''

  if (typeof value !== 'string') {
    throw createError({ statusCode: 400, statusMessage: `${label} tidak valid.` })
  }

  const text = value.trim()

  if (!options.allowEmpty && !text) {
    throw createError({ statusCode: 400, statusMessage: `${label} wajib diisi.` })
  }

  if (text.length > maxLength) {
    throw createError({ statusCode: 400, statusMessage: `${label} maksimal ${maxLength} karakter.` })
  }

  return text
}

export function optionalOrder(value: unknown): string {
  if (value === undefined || value === null || value === '') return ''
  const number = Number(value)
  if (!Number.isInteger(number) || number < 0 || number > 9999) {
    throw createError({ statusCode: 400, statusMessage: 'Urutan harus berupa angka 0–9999.' })
  }
  return String(number)
}

export function requireOneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw createError({ statusCode: 400, statusMessage: `${label} tidak valid.` })
  }
  return value as T
}

/** ID sesi browser peserta (acak, dibuat di frontend). */
export function optionalSessionId(value: unknown): string {
  if (typeof value !== 'string') return ''
  return /^[a-zA-Z0-9-]{8,64}$/.test(value) ? value : ''
}
