import bcrypt from 'bcryptjs'
import { adminTable, findAdminByUsername } from '../repositories/admin.repository'
import { ADMIN_STATUS } from '../../shared/utils/status'

const INVALID_LOGIN = 'Username atau kata sandi salah.'

/** Hash dummy agar waktu respons sama walau username tidak terdaftar. */
const DUMMY_HASH = '$2b$12$CRwykDv53UIH4iYTmwOQdu75m8AJescbNgnz1GQY5o7W424dtYzyq'

export async function loginAdmin(username: string, password: string) {
  const admin = await findAdminByUsername(username)
  const valid = await bcrypt.compare(password, admin?.password_hash || DUMMY_HASH)

  if (!admin || !valid) {
    throw createError({ statusCode: 401, statusMessage: INVALID_LOGIN })
  }

  if (admin.status !== ADMIN_STATUS.ACTIVE) {
    throw createError({ statusCode: 403, statusMessage: 'Akun admin tidak aktif.' })
  }

  // Waktu login terakhir dicatat; kegagalan di sini tidak menggagalkan login.
  await adminTable.update(admin.admin_id, { last_login_at: new Date().toISOString() }).catch(() => null)

  return { adminId: admin.admin_id, username: admin.username, nama: admin.nama }
}
