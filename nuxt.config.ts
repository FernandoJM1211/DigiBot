// https://nuxt.com/docs/api/configuration/nuxt-config

/**
 * Header keamanan khusus production (mode dev memakai HMR/eval Vite yang akan terblokir CSP).
 * - CSP: skrip, gaya, gambar, font, dan koneksi hanya dari domain sendiri; tidak bisa disisipkan iframe situs lain.
 *   'unsafe-inline' diperlukan untuk skrip/gaya inline bawaan Nuxt (data halaman & skrip warna tema).
 * - HSTS: browser selalu memakai HTTPS.
 */
const productionSecurityHeaders: Record<string, string> = process.env.NODE_ENV === 'production'
  ? {
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
      ].join('; '),
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    }
  : {}

export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: true },
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],

  colorMode: {
    preference: 'light',
    fallback: 'light',
  },

  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      title: 'DigiBot',
      titleTemplate: '%s · DigiBot',
      meta: [
        { name: 'description', content: 'DigiBot, asisten virtual Direktorat Teknologi dan Digitalisasi Pembelajaran.' },
        { name: 'theme-color', content: '#cb5eee' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'X-Frame-Options': 'SAMEORIGIN',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        ...productionSecurityHeaders,
      },
    },
    '/admin/**': { ssr: false },
  },

  /*
   * Fungsi server di Vercel dijalankan di Singapura (sin1) — paling dekat dengan peserta di Indonesia.
   * Ditulis di kode (bukan hanya di dashboard) agar pasti berlaku di setiap deploy. Paket Hobby: 1 region.
   */
  nitro: {
    vercel: {
      functions: { regions: ['sin1'] },
    },
  },
})
