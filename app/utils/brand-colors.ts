/**
 * Warna tema halaman chat yang bisa dipilih pengguna (docs/08 K-12).
 * Disimpan di localStorage browser pengguna; tidak ada request ke server.
 */

export type BrandColors = { a: string, b: string }

export const DEFAULT_BRAND: BrandColors = { a: '#cb5eee', b: '#4be1ec' }
export const BRAND_STORAGE_KEY = 'digibot:warna'

/**
 * Paduan warna siap pakai: dua rona yang jelas berbeda (bukan senada), berjarak rona
 * ±90–150° agar tengah gradien tidak kusam. "Default" = warna bawaan DigiBot (K-22).
 */
export const BRAND_PRESETS: { name: string, colors: BrandColors }[] = [
  { name: 'Default', colors: DEFAULT_BRAND },
  { name: 'Senja', colors: { a: '#f97316', b: '#8b5cf6' } },
  { name: 'Permen', colors: { a: '#ec4899', b: '#38bdf8' } },
  { name: 'Tropis', colors: { a: '#10b981', b: '#facc15' } },
  { name: 'Aurora', colors: { a: '#6366f1', b: '#2dd4bf' } },
  { name: 'Laguna', colors: { a: '#0ea5e9', b: '#a3e635' } },
  { name: 'Koral', colors: { a: '#f43f5e', b: '#fbbf24' } },
  { name: 'Lavender', colors: { a: '#a78bfa', b: '#34d399' } },
]

/** Grid palet: kolom = rona, baris = kecerahan (terang → gelap). */
export const BRAND_PALETTE: string[][] = [
  // red, orange, amber, yellow, lime, green, emerald, teal, cyan, sky, blue, indigo, violet, purple, fuchsia, pink, rose, slate
  ['#fca5a5', '#fdba74', '#fcd34d', '#fde047', '#bef264', '#86efac', '#6ee7b7', '#5eead4', '#67e8f9', '#7dd3fc', '#93c5fd', '#a5b4fc', '#c4b5fd', '#d8b4fe', '#f0abfc', '#f9a8d4', '#fda4af', '#cbd5e1'],
  ['#f87171', '#fb923c', '#fbbf24', '#facc15', '#a3e635', '#4ade80', '#34d399', '#2dd4bf', '#22d3ee', '#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#f472b6', '#fb7185', '#94a3b8'],
  ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#64748b'],
  ['#dc2626', '#ea580c', '#d97706', '#ca8a04', '#65a30d', '#16a34a', '#059669', '#0d9488', '#0891b2', '#0284c7', '#2563eb', '#4f46e5', '#7c3aed', '#9333ea', '#c026d3', '#db2777', '#e11d48', '#475569'],
  ['#b91c1c', '#c2410c', '#b45309', '#a16207', '#4d7c0f', '#15803d', '#047857', '#0f766e', '#0e7490', '#0369a1', '#1d4ed8', '#4338ca', '#6d28d9', '#7e22ce', '#a21caf', '#be185d', '#be123c', '#334155'],
]

const HEX_PATTERN = /^#[0-9a-f]{6}$/i

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_PATTERN.test(value)
}

function toRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`
}

function luminance([r, g, b]: [number, number, number]): number {
  const linear = (channel: number) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** Kontras terhadap putih (WCAG). */
function contrastOnWhite(rgb: [number, number, number]): number {
  return 1.05 / (luminance(rgb) + 0.05)
}

type Oklab = [number, number, number]

const toLinear = (channel: number) => {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const fromLinear = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

function rgbToOklab(rgb: [number, number, number]): Oklab {
  const [r, g, b] = rgb.map(toLinear) as [number, number, number]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

/** Oklab → RGB linear (bisa di luar gamut). */
function oklabToLinear([L, A, B]: Oklab): [number, number, number] {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

/** Warna OKLCH → RGB; chroma dikurangi seperlunya agar masuk gamut sRGB. */
function oklchToRgb(L: number, C: number, hue: number): [number, number, number] {
  for (let chroma = C; chroma >= 0; chroma -= 0.002) {
    const linear = oklabToLinear([L, chroma * Math.cos(hue), chroma * Math.sin(hue)])
    if (linear.every((c) => c >= -0.0001 && c <= 1.0001)) {
      return linear.map((c) => fromLinear(Math.min(1, Math.max(0, c)))) as [number, number, number]
    }
  }
  return [0, 0, 0]
}

/**
 * Versi warna yang cukup gelap untuk TEKS di atas putih (kontras ≥ 4,5:1).
 * Hanya kecerahan (OKLCH L) yang diturunkan; rona dan kepekatan dipertahankan
 * sehingga cyan tetap cyan, tidak berubah kusam/kehijauan. Warna yang sudah cukup gelap dikembalikan apa adanya.
 */
export function inkColor(hex: string): string {
  const rgb = toRgb(hex)
  if (contrastOnWhite(rgb) >= 4.5) return hex

  const [L, A, B] = rgbToOklab(rgb)
  const chroma = Math.hypot(A, B)
  const hue = Math.atan2(B, A)

  // Cari L tertinggi yang masih memenuhi kontras (pencarian biner).
  let low = 0
  let high = L
  for (let step = 0; step < 24; step++) {
    const mid = (low + high) / 2
    if (contrastOnWhite(oklchToRgb(mid, chroma, hue)) >= 4.5) low = mid
    else high = mid
  }
  return toHex(oklchToRgb(low, chroma, hue))
}

/** Variabel CSS yang dipasang di <html>. */
export function brandCssVariables(colors: BrandColors): Record<string, string> {
  return {
    '--color-brand-a': colors.a,
    '--color-brand-b': colors.b,
    '--color-brand-a-ink': inkColor(colors.a),
    '--color-brand-b-ink': inkColor(colors.b),
  }
}
