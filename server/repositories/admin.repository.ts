import { createTable } from './sheet-table'

/** Sheet `admin` — akun admin (docs/04). `password_hash` tidak boleh dikirim ke frontend. */
export const ADMIN_COLUMNS = [
  'admin_id',
  'username',
  'nama',
  'password_hash',
  'status',
  'last_login_at',
  'created_at',
  'updated_at',
] as const

export const adminTable = createTable('admin', ADMIN_COLUMNS, 'ADM')
export type AdminRecord = ReturnType<typeof adminTable.parse>[number]

/** Username: huruf kecil, angka, titik, garis bawah, atau strip (3–50 karakter). */
export const USERNAME_PATTERN = /^[a-z0-9._-]{3,50}$/

export async function findAdminByUsername(username: string): Promise<AdminRecord | null> {
  const normalized = username.trim().toLowerCase()
  const [found] = await adminTable.findWhere((admin) => admin.username.trim().toLowerCase() === normalized)
  return found ?? null
}
