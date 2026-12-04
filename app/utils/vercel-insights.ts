/**
 * Vercel Web Analytics + Speed Insights (K-28) — versi script resmi tanpa paket npm
 * (paket `@vercel/analytics` mensyaratkan vue-router 4, sedangkan Nuxt 4.7 memakai vue-router 5).
 *
 * - Script disajikan Vercel dari domain sendiri (`/_vercel/...`), jadi CSP `script-src 'self'` dan
 *   `connect-src 'self'` tetap cukup. Tanpa cookie; tidak mengirim isi chat.
 * - Hanya dipasang di halaman chat peserta (bukan admin) dan hanya di build production
 *   (di `npm run dev` rute `/_vercel/*` tidak ada).
 * - Data tampil setelah Analytics & Speed Insights di-Enable di dashboard Vercel.
 */
export const vercelInsightScripts = import.meta.dev
  ? []
  : [
      {
        innerHTML: 'window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};',
        tagPosition: 'head' as const,
      },
      { src: '/_vercel/insights/script.js', defer: true, tagPosition: 'head' as const },
      {
        innerHTML: 'window.si=window.si||function(){(window.siq=window.siq||[]).push(arguments)};',
        tagPosition: 'bodyClose' as const,
      },
      { src: '/_vercel/speed-insights/script.js', defer: true, tagPosition: 'bodyClose' as const },
    ]
