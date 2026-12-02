/**
 * Perlindungan CSRF sederhana: request yang mengubah data (POST/PUT/PATCH/DELETE) ke /api
 * harus berasal dari origin yang sama dengan host aplikasi.
 */
export default defineEventHandler((event) => {
  if (!event.path.startsWith('/api/')) return

  const method = event.method.toUpperCase()
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return

  const origin = getRequestHeader(event, 'origin')
  if (!origin) return // mis. request dari server/CLI; cookie admin tetap SameSite=Lax.

  const host = getRequestHost(event, { xForwardedHost: true })

  let originHost = ''
  try {
    originHost = new URL(origin).host
  } catch {
    // origin tidak valid → ditolak di bawah.
  }

  if (originHost !== host) {
    throw createError({ statusCode: 403, statusMessage: 'Asal permintaan tidak diizinkan.' })
  }
})
