# 06 — Konvensi Kode

## Penamaan

| Hal | Aturan | Contoh |
| --- | --- | --- |
| Folder & file | kebab-case | `order-item.service.ts` |
| Komponen Vue | PascalCase | `DashboardShell.vue` |
| Route & sheet | Bahasa Indonesia | `/admin/pertanyaan`, sheet `pengetahuan` |
| Nilai status | konstanta di `shared/utils/status.ts` | `CONTENT_STATUS.ACTIVE` |
| Kolom sheet & field API | snake_case | `application_status` |
| Body request dari frontend | camelCase | `{ pertanyaanId, sesiId }` |
| Variabel/fungsi TS | camelCase | `findApplicationById` |
| Repository | `find*`, `create*`, `update*` | `findUserByEmail` |
| Service | kata kerja bisnis | `createPeriod`, `activateAccount` |
| Teks UI, error, komentar | Bahasa Indonesia | `'Data tidak ditemukan.'` |

## Arsitektur Backend

```
server/api/xxx.get.ts         ← 1. otorisasi (requireAdmin) / rate limit (publik)
                                 2. ambil & validasi input (tipe, wajib, panjang)
                                 3. panggil service
                                 4. bentuk respons
server/services/xxx.service.ts ← aturan bisnis, gabungan beberapa repository,
                                 lempar createError dengan pesan yang jelas
server/repositories/xxx.repository.ts ← baca/tulis satu sheet, mapping row ↔ object
```

- Endpoint **tidak** memanggil `server/utils/google-sheets.ts` langsung.
- Repository **tidak** memeriksa sesi.
- Panggilan Gemini hanya lewat `server/services/gemini.service.ts`.
- Repository yang dipakai oleh script CLI harus meng-import `createError` dari `'h3'`
  secara eksplisit (auto-import Nitro tidak tersedia di luar Nuxt).

### Template endpoint

```ts
// server/api/admin/contoh/[id].patch.ts
import { updateSesuatu } from '../../../services/contoh.service'

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event)
  const id = requireRouterParam(event, 'id', 'ID contoh')

  const body = await readBody<{ name?: unknown }>(event)

  if (typeof body?.name !== 'string' || !body.name.trim() || body.name.length > 200) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Nama wajib diisi (maksimal 200 karakter).',
    })
  }

  const result = await updateSesuatu(id, body.name.trim(), admin.adminId)

  return {
    success: true,
    message: 'Data berhasil diperbarui.',
    data: result,
  }
})
```

### Format respons

```jsonc
// sukses
{ "success": true, "message": "...", "data": { ... } }

// gagal (otomatis dari createError)
{ "statusCode": 400, "statusMessage": "Pesan untuk pengguna", "data": { "errors": { "field": "..." } } }
```

### Kode status HTTP

| Kode | Kapan |
| --- | --- |
| 400 | Input tidak valid |
| 401 | Belum login / sesi tidak valid |
| 403 | Login tapi role tidak berhak, atau origin request ditolak |
| 404 | Data tidak ditemukan |
| 409 | Bentrok dengan kondisi data (status tidak sesuai, duplikat, periode lain masih aktif) |
| 410 | Token kedaluwarsa |
| 413 | Berkas/request terlalu besar |
| 429 | Terlalu banyak percobaan |
| 500 | Kesalahan server/konfigurasi |

### Operasi multi-langkah

Google Sheets tidak punya transaksi. Untuk proses dengan beberapa penulisan:
- Lakukan semua **validasi sebelum** menulis apa pun (dan sebelum unggah ke Drive).
- Buat proses **aman diulang** (cek apakah langkah sudah pernah dilakukan).

## Frontend

- `<script setup lang="ts">`, Composition API.
- Data awal halaman: `await useFetch(...)` (ikut SSR). Aksi pengguna: `$fetch(...)`.
- Data admin login: `const { admin } = useAdmin()`; panggilan API admin lewat `adminFetch()` (401 → ke login).
- Setiap halaman admin memanggil `definePageMeta({ layout: 'admin' })`.
- Komponen bersama antar-role taruh di `app/components/<domain>/`, jangan menyalin halaman.
- **Nama komponen otomatis = nama folder + nama file.** `components/order/DraftBar.vue`
  dipanggil `<OrderDraftBar>`, bukan `<DraftBar>`. Nama yang salah
  tidak memunculkan error typecheck, komponennya hanya tidak tampil. Cek `.nuxt/components.d.ts` jika ragu.
- Tipe respons API ditulis sebagai `type` di halaman (belum ada folder tipe bersama).
  Jika satu tipe dipakai ≥ 2 tempat, pindahkan ke `shared/types/`.
- Label status → `shared/utils/status.ts`, jangan membuat map label sendiri.
- Teks dari admin/AI → `formatMessage()`; satu-satunya `v-html` yang diizinkan.

## Checklist Keamanan (setiap endpoint/fitur baru)

- [ ] Endpoint admin: `requireAdmin(event)` di baris pertama.
- [ ] Endpoint publik: `assertRateLimit(...)`, dan hanya mengembalikan data yang aktif & dibutuhkan.
- [ ] Form publik yang menulis ke sheet: batas per jam & per hari, jebakan bot (kolom tersembunyi `website`), tanpa menyimpan IP/data pribadi (contoh: `api/chat/masukan.post.ts`).
- [ ] Teks pengguna yang masuk ke prompt AI dibatasi panjangnya; system prompt tetap membatasi jawaban ke bahan.
- [ ] Semua input dicek tipe dan panjang maksimumnya; `readBody` diperlakukan `unknown`.
- [ ] Tidak ada `password_hash`, API key, atau `SESSION_SECRET` dalam respons maupun log.
- [ ] Tidak memakai `v-html` kecuali hasil `formatMessage()`.
- [ ] Request yang mengubah data memakai POST/PATCH (dilindungi `server/middleware/origin-check.ts`), bukan GET.
- [ ] Jawaban AI melewati `keepKnownLinks()`: tautan yang tidak tertulis di bahan dibuang (anti-phishing lewat manipulasi prompt).
- [ ] Pesan, riwayat (dikirim browser, bisa dipalsukan), dan isi bahan diperlakukan sebagai DATA di system prompt, bukan perintah.
- [ ] Sumber eksternal baru (skrip/font/API dari domain lain) wajib ditambahkan ke CSP di `nuxt.config.ts`, atau akan terblokir di production.

## Git

- Branch fitur dari `main`: `feat/<nama-fitur>`, `fix/...`.
- Pesan commit singkat, jelas, boleh Bahasa Indonesia: `feat: fallback model gemini`.
- Jangan commit `.env`, kredensial Google, token OAuth, atau API key.
