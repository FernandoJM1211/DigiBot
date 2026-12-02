import type { H3Event } from 'h3'

/**
 * Sesi admin tanpa tabel sesi: cookie berisi data admin + masa berlaku, ditandatangani HMAC
 * (SESSION_SECRET). Cocok untuk Vercel (serverless) dan hemat kuota Sheets.
 * Konsekuensi: admin yang dinonaktifkan tetap bisa masuk sampai sesinya habis (maks. SESSION_HOURS).
 */
export const SESSION_COOKIE = 'digibot_admin'
const SESSION_HOURS = 8

export type AdminSession = {
  adminId: string
  username: string
  nama: string
  /** Waktu kedaluwarsa (epoch ms). */
  exp: number
}

export function setAdminSession(event: H3Event, admin: Omit<AdminSession, 'exp'>) {
  const session: AdminSession = { ...admin, exp: Date.now() + SESSION_HOURS * 3_600_000 }
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url')

  setCookie(event, SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: !import.meta.dev,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_HOURS * 3_600,
  })
}

export function clearAdminSession(event: H3Event) {
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
}

export function getAdminSession(event: H3Event): AdminSession | null {
  const cookie = getCookie(event, SESSION_COOKIE)
  if (!cookie) return null

  const [payload, signature] = cookie.split('.')
  if (!payload || !signature || !verifySignature(payload, signature)) return null

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AdminSession
    if (typeof session.exp !== 'number' || session.exp < Date.now()) return null
    return session
  } catch {
    return null
  }
}

/** Wajib dipanggil di awal setiap endpoint `/api/admin/**` (kecuali login). */
export function requireAdmin(event: H3Event): AdminSession {
  const session = getAdminSession(event)

  if (!session) {
    throw createError({ statusCode: 401, statusMessage: 'Sesi berakhir. Silakan masuk kembali.' })
  }

  return session
}

export function requireRouterParam(event: H3Event, name: string, label: string): string {
  const value = getRouterParam(event, name)
  if (!value || value.length > 64) {
    throw createError({ statusCode: 400, statusMessage: `${label} tidak valid.` })
  }
  return value
}
