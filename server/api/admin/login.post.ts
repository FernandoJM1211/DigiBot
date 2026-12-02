import { loginAdmin } from '../../services/auth.service'

export default defineEventHandler(async (event) => {
  assertRateLimit(`login:${getClientIp(event)}`, 10, 15 * 60_000, 'Terlalu banyak percobaan masuk. Silakan coba lagi 15 menit lagi.')

  const body = await readBody<{ username?: unknown, password?: unknown }>(event)
  const username = requireText(body?.username, 'Username', 50)
  const password = requireText(body?.password, 'Kata sandi', 200)

  const admin = await loginAdmin(username, password)
  setAdminSession(event, admin)

  return { success: true, message: 'Berhasil masuk.', data: { nama: admin.nama, username: admin.username } }
})
