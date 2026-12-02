import {
  BRAND_STORAGE_KEY,
  DEFAULT_BRAND,
  brandCssVariables,
  isHexColor,
  type BrandColors,
} from '~/utils/brand-colors'

/**
 * Warna tema halaman chat pilihan pengguna. Diterapkan sebagai variabel CSS di <html>
 * dan disimpan di localStorage (per browser). Tidak ada request ke server.
 *
 * Supaya tidak "berkedip" dari warna bawaan saat halaman dimuat, variabel yang sudah jadi
 * juga disimpan dan dipasang oleh skrip kecil di <head> (lihat `brandHeadScript`).
 */
export function useBrandTheme() {
  const colors = useState<BrandColors>('brand-colors', () => ({ ...DEFAULT_BRAND }))

  function apply(value: BrandColors) {
    const variables = brandCssVariables(value)
    for (const [name, color] of Object.entries(variables)) {
      document.documentElement.style.setProperty(name, color)
    }
    return variables
  }

  function set(value: BrandColors) {
    colors.value = { ...value }
    const variables = apply(value)
    localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify({ ...value, variables }))
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(BRAND_STORAGE_KEY) ?? 'null') as Partial<BrandColors> | null
      if (saved && isHexColor(saved.a) && isHexColor(saved.b)) {
        // Disimpan ulang agar variabel turunan (warna ink) mengikuti rumus terbaru.
        set({ a: saved.a, b: saved.b })
      }
    } catch {
      // Data rusak diabaikan; tetap warna bawaan.
    }
  }

  function reset() {
    localStorage.removeItem(BRAND_STORAGE_KEY)
    colors.value = { ...DEFAULT_BRAND }
    apply(DEFAULT_BRAND)
  }

  const isDefault = computed(() => colors.value.a === DEFAULT_BRAND.a && colors.value.b === DEFAULT_BRAND.b)

  return { colors, set, load, reset, isDefault }
}

/**
 * Skrip <head>: memasang variabel warna tersimpan sebelum halaman tampil (mencegah kedip warna).
 * Hanya membaca localStorage; nilai divalidasi sebagai warna hex.
 */
export const brandHeadScript = `try{var s=JSON.parse(localStorage.getItem('${BRAND_STORAGE_KEY}')||'null');`
  + `if(s&&s.variables){for(var k in s.variables){var v=s.variables[k];`
  + `if(/^--color-brand-[a-z-]+$/.test(k)&&/^#[0-9a-f]{6}$/i.test(v))document.documentElement.style.setProperty(k,v)}}}catch(e){}`
