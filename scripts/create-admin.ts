/**
 * Membuat akun admin baru, atau mengganti kata sandi bila username sudah terdaftar.
 *
 *   npm run create-admin
 */
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import bcrypt from 'bcryptjs'
import { adminTable, findAdminByUsername, USERNAME_PATTERN } from '../server/repositories/admin.repository'

/** Input interaktif, atau 3 baris dari pipe (username, nama, kata sandi) bila bukan terminal. */
async function readInput(): Promise<[string, string, string]> {
  if (!stdin.isTTY) {
    let text = ''
    for await (const chunk of stdin) text += chunk
    const [username = '', nama = '', password = ''] = text.split(/\r?\n/)
    return [username, nama, password]
  }

  const rl = createInterface({ input: stdin, output: stdout })
  const username = await rl.question('Username admin: ')
  const nama = await rl.question('Nama admin    : ')
  const password = await rl.question('Kata sandi (min. 8 karakter): ')
  rl.close()
  return [username, nama, password]
}

async function main() {
  const [rawUsername, rawNama, password] = await readInput()
  const username = rawUsername.trim().toLowerCase()
  const nama = rawNama.trim()

  if (!USERNAME_PATTERN.test(username)) throw new Error('Username hanya huruf kecil, angka, titik, garis bawah, atau strip (3–50 karakter).')
  if (!nama) throw new Error('Nama wajib diisi.')
  if (password.length < 8) throw new Error('Kata sandi minimal 8 karakter.')

  const passwordHash = await bcrypt.hash(password, 12)
  const now = new Date().toISOString()
  const existing = await findAdminByUsername(username)

  if (existing) {
    await adminTable.update(existing.admin_id, { nama, password_hash: passwordHash, status: 'ACTIVE', updated_at: now })
    console.log(`✔ Admin ${username} diperbarui.`)
  } else {
    const created = await adminTable.create({
      username,
      nama,
      password_hash: passwordHash,
      status: 'ACTIVE',
      last_login_at: '',
      created_at: now,
      updated_at: now,
    })
    console.log(`✔ Admin ${created.admin_id} (${username}) dibuat.`)
  }

  console.log('\nCatatan: kata sandi yang diketik tadi terlihat di terminal — bersihkan layar bila perlu.')
}

main().catch((error) => {
  console.error('✖ Gagal:', (error as Error).message)
  process.exit(1)
})
