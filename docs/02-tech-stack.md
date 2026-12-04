# 02 — Tech Stack

## Ringkasan

| Lapisan | Teknologi | Versi | Catatan |
| --- | --- | --- | --- |
| Framework | **Nuxt** | 4.7 | Full-stack: frontend (Vue) + backend (Nitro) |
| UI library | **Nuxt UI** | 4.13 | Komponen `U*`; font Plus Jakarta Sans lewat `@nuxt/fonts` |
| CSS | **Tailwind CSS** | 4.3 | Diimpor lewat `app/assets/css/main.css` |
| Bahasa | **TypeScript** | 6.x | `.ts` dan `<script setup lang="ts">` |
| Ikon | **Lucide** via Nuxt UI | — | Format `i-lucide-<nama>` |
| Database | **Google Sheets API** | `googleapis` 190 | Lewat Service Account |
| AI | **Gemini API** (REST `generateContent`) | v1beta | Tanpa SDK; `server/services/gemini.service.ts` |
| Hash kata sandi | **bcryptjs** | 3.x | 12 salt rounds |
| Script CLI | **tsx** | 4.x | `scripts/` |
| Runtime | **Node.js** | ≥ 20.6 (dev: 24) | Perlu `--env-file` untuk script |
| Hosting | **Vercel** | — | Deploy otomatis dari branch `main` (setelah repo GitHub dibuat) |

## Kenapa Google Sheets?

Data mudah dilihat dan diolah tim non-teknis tanpa server database. Konsekuensinya:

- **Tidak ada transaksi** dan **tidak ada index** — setiap pencarian membaca seluruh sheet.
- **Kuota API** ±60 request baca/menit per service account. Karena itu:
  - konten chat (kategori + pertanyaan + pengetahuan) dibaca **sekali** dengan `batchGet` lalu di-cache 60 detik;
  - log ditulis dengan ID acak (tanpa membaca sheet), feedback menulis langsung ke baris tertentu.
- Semua nilai **string**; tanggal ISO 8601 UTC.

Pola repository memudahkan migrasi ke database sungguhan kelak (cukup ganti `server/repositories/`).

## Gemini (pertanyaan bebas)

Per 2 Des 2026 — batas dari AI Studio → *Rate limit* project DigiBot, kualitas dari uji 9 pertanyaan (K-21):

| Urutan | Model | RPM | RPD | Uji kualitas | Catatan |
| --- | --- | --- | --- | --- | --- |
| 1 | `gemini-3.5-flash-lite` | 15 | 500 | 9/9, ±0,7 dtk | Tercepat |
| 2 | `gemini-3.1-flash-lite` | 15 | 500 | 9/9, ±2,9 dtk | |
| 3 | `gemini-3-flash-preview` | 5 | 20 | 9/9, ±3,2 dtk | *Preview*: bisa dihentikan Google |
| 4 | `gemini-4-hydrogen` | 5 | 20 | 4/4 yang terjawab | Sering 503 "high demand" |
| 5 | `gemini-3.6-flash` | 5 | 20 | 9/9, ±17 dtk | Lambat |
| 6 | `gemini-3.8-flash` | 5 | 20 | – | 503 "high demand" saat diuji |
| – | `gemini-2.5-flash(-lite)` | – | – | 404 | Tidak tersedia untuk pengguna baru |
| – | `gemma-4-31b-it` / `26b` | 30 | 14.400 | 1/9 | TPM 16K, sering 503 & *malformed*; tidak dipakai |
| – | Gemini 4 Carbon/Argon/Neon, Pro | 0 | 0 | – | Tidak tersedia di tier gratis |

Kapasitas AI total ±50 permintaan/menit dan **±1.080/hari** (jawaban card/FAQ/cache/sapaan tidak memakai kuota).
Batas & daftar model sering berubah: cek ulang di AI Studio (Rate limit) dan uji ulang sebelum mengubah urutan.

- Batas berlaku **per project**, bukan per API key. RPD di-reset tengah malam waktu Pasifik (±15.00 WIB).
- Urutan model diatur di env `GEMINI_MODELS` (tanpa ubah kode; nilai di atas wajib sama di Vercel).
  *Cooldown* model: 429 per menit → sesuai `retryDelay`; 429 kuota harian, 404/403 → sampai reset harian;
  503 "high demand" → 30 detik. Satu pertanyaan maksimal 45 detik untuk semua percobaan model.
- Tier gratis: konten **dipakai Google untuk meningkatkan produk** → peserta diingatkan agar tidak menulis data pribadi.
- Bahan pengetahuan dikirim utuh di setiap pertanyaan (belum RAG). Pantau ukuran di halaman Pengetahuan AI;
  bila sudah puluhan ribu token, pertimbangkan penyaringan per topik.

## Environment Variable

Salin `.env.example` menjadi `.env` lalu isi.

| Variabel | Wajib | Fungsi |
| --- | --- | --- |
| `APP_BASE_URL` | — | URL publik aplikasi (dokumentasi; validasi origin memakai header Host) |
| `GOOGLE_SPREADSHEET_ID` | ✅ | Spreadsheet database |
| `GOOGLE_APPLICATION_CREDENTIALS` | ✅* | Path file JSON Service Account — lokal |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | ✅* | Isi JSON Service Account (mentah/base64) — Vercel. Diutamakan bila diisi |
| `GEMINI_API_KEY` | ✅ | API key dari Google AI Studio |
| `GEMINI_MODELS` | — | Urutan model, dipisah koma (lihat tabel Gemini di atas) |
| `SESSION_SECRET` | ✅ | Kunci HMAC sesi admin & referensi log, min. 32 karakter acak |

\* Cukup salah satu.

Variabel dibaca lewat `process.env` agar repository bisa dipakai script CLI.

## Setup Pertama Kali

1. **Google Cloud** → buat project → aktifkan *Google Sheets API* → buat **Service Account** → unduh kunci JSON
   ke `credentials/service-account.json` (folder ini di-ignore git).
2. Buat **Google Spreadsheet** kosong → bagikan ke email Service Account sebagai **Editor** → salin ID-nya.
3. **Google AI Studio** → buat API key.
4. Isi `.env`, lalu:
   ```bash
   npm install
   npm run setup-sheets -- --contoh   # membuat sheet + header + data contoh
   npm run create-admin               # akun admin pertama
   npm run dev
   ```
5. Buka `http://localhost:3000` (chat) dan `http://localhost:3000/admin` (admin).

## Deploy ke Vercel

1. Push ke GitHub → *Import Project* di Vercel (preset Nuxt terdeteksi otomatis).
2. Isi env di Vercel: `GOOGLE_SPREADSHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON` (isi JSON, sebaiknya base64),
   `GEMINI_API_KEY`, `GEMINI_MODELS`, `SESSION_SECRET`.
3. Region fungsi: **Singapura (`sin1`)**, ditetapkan di `nuxt.config.ts` (`nitro.vercel.functions.regions`) — pengaturan
   di dashboard saja tidak terbaca oleh hasil build Nuxt. Cek: header `X-Vercel-Id` respons `/api/...` harus `sin1::sin1::…`.
   Paket Hobby hanya boleh 1 region.
4. **Web Analytics & Speed Insights** (K-28): script resmi tanpa paket npm di `app/utils/vercel-insights.ts`, hanya di
   halaman chat & build production. Aktifkan di dashboard: proyek → **Analytics → Enable** dan **Speed Insights → Enable**.
   Kuota Hobby: Analytics 50.000 event/bulan; Speed Insights 10.000 event per 30 hari (bergulir) — bila habis, pengumpulan
   data berhenti sementara (tanpa biaya).
5. Catatan serverless: cache konten, cache jawaban, cooldown model, dan rate limit tersimpan di memori
   **per instance** (lihat docs/07).

## Tool Pengembangan

- **VS Code** + ekstensi *Vue - Official* dan *Tailwind CSS IntelliSense*.
- `npm run typecheck` (`vue-tsc`).
