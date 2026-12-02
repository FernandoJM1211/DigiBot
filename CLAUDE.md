# CLAUDE.md — Panduan Pengembangan DigiBot

File ini dibaca otomatis oleh asisten AI (Claude Code) di setiap sesi.
Isinya ringkas; detail ada di folder [docs/](docs/).

## Tentang Proyek

**DigiBot** adalah chatbot publik (tanpa login) milik **Direktorat Teknologi dan Digitalisasi Pembelajaran**
untuk menjawab pertanyaan peserta (umumnya peserta VPL dan ASN).
Alur singkat: peserta membuka chatbot → disapa DigiBot → memilih **kategori → card pertanyaan** (jawaban
siap pakai dari admin) **atau** mengetik **pertanyaan bebas** (dijawab AI Gemini berdasarkan bahan pengetahuan)
→ ditanya "ada pertanyaan lain?" → bila tidak terjawab diarahkan ke **WhatsApp admin**.
Admin mengelola kategori, pertanyaan, dan bahan pengetahuan, serta melihat statistik.
Alur lengkap: [docs/01-gambaran-sistem.md](docs/01-gambaran-sistem.md).

Stack: **Nuxt 4 + Nuxt UI 4 + Tailwind CSS 4**, database **Google Sheets**, AI **Gemini API (tier gratis)**,
hosting **Vercel**. Bahasa UI, pesan error, dan komentar kode: **Bahasa Indonesia**.

## Dokumentasi

| File | Isi |
| --- | --- |
| [docs/01-gambaran-sistem.md](docs/01-gambaran-sistem.md) | Apa sistem ini, pengguna, alur chat, status |
| [docs/02-tech-stack.md](docs/02-tech-stack.md) | Teknologi, environment variable, setup, model Gemini |
| [docs/03-struktur-proyek.md](docs/03-struktur-proyek.md) | Fungsi setiap folder dan file |
| [docs/04-database.md](docs/04-database.md) | Sheet di Google Sheets beserta kolomnya |
| [docs/05-panduan-ui.md](docs/05-panduan-ui.md) | Style guide: palet gradien tema (chat & admin), tata letak admin ala CMSP |
| [docs/06-konvensi-kode.md](docs/06-konvensi-kode.md) | Pola kode backend/frontend + checklist keamanan |
| [docs/07-status-pengembangan.md](docs/07-status-pengembangan.md) | Fitur yang sudah/belum ada, known issues |
| [docs/08-keputusan-skenario.md](docs/08-keputusan-skenario.md) | Log keputusan yang disepakati |

**Baca dokumen yang relevan sebelum mengerjakan fitur.** Setelah menambah fitur, sheet,
atau file baru, **perbarui dokumen terkait** (terutama 03, 04, dan 07). Setiap skenario yang
didiskusikan lalu disepakati dengan pemilik proyek **dicatat di 08** (entri baru, jangan hapus yang lama).

## Aturan Wajib

1. Hanya ada satu role: **admin**. Endpoint `/api/admin/**` (kecuali `login`) wajib diawali
   `requireAdmin(event)`. Middleware frontend hanya untuk redirect, bukan pengaman.
2. Endpoint publik `/api/chat/**` wajib diberi `assertRateLimit` dan tidak boleh mengembalikan data
   selain yang dibutuhkan chat (mis. jawaban hanya untuk pertanyaan yang dipilih).
3. **Alur lapisan backend:** `server/api` (validasi input + otorisasi) → `server/services`
   (logika bisnis) → `server/repositories` (baca/tulis sheet). Endpoint tidak memanggil
   Google Sheets atau Gemini langsung.
4. **Jangan pernah** mengirim `password_hash`, `GEMINI_API_KEY`, atau `SESSION_SECRET` ke frontend/log.
5. Validasi semua input di server (tipe, wajib, panjang maksimum — `shared/utils/limits.ts`).
   Input dari `readBody` bertipe `unknown` sampai dicek.
6. Tulis ke sheet selalu lewat repository (memakai `valueInputOption: RAW`).
7. Teks dari admin/AI ditampilkan lewat `formatMessage()` (escape dulu, baru format). Jangan `v-html` teks mentah.
8. AI hanya boleh menjawab dari bahan pengetahuan + FAQ (system prompt di `chat.service.ts`).
   Jangan melonggarkan aturan ini tanpa persetujuan pemilik proyek.
9. Ikuti [docs/05-panduan-ui.md](docs/05-panduan-ui.md). Jangan menambah dependency baru tanpa alasan kuat.
10. Jangan commit `.env`, file kredensial Google, atau API key.

## Cara Kerja dengan Asisten

- Balas dalam **Bahasa Indonesia**.
- **Commit/push hanya bila diminta.** Bila diminta "commit push lalu merge ke main": commit di branch fitur,
  push, merge fast-forward ke `main`, push `main`, lalu kembali ke branch fitur.
- `.vscode/settings.json` tidak ikut commit.
- Teks UI singkat: label tombol 1–2 kata, satu ikon, tanpa panah; deskripsi panel/tabel pendek.
- Untuk keputusan bisnis yang belum jelas, **tanyakan dulu** dan beri rekomendasi; setelah disepakati catat di docs/08.
- Pemeriksaan data di spreadsheet bersifat **baca saja** dan tidak menampilkan data pribadi atau rahasia.
- Batas kuota Gemini sering berubah: **cek dokumentasi resmi / AI Studio**, jangan mengandalkan ingatan.

## Perintah

```bash
npm run dev                 # development (http://localhost:3000)
npm run build               # build production
npm run typecheck           # pemeriksaan TypeScript
npm run setup-sheets        # membuat sheet + header (tambah `-- --contoh` untuk data contoh)
npm run create-admin        # membuat/memperbarui akun admin
```

Sebelum menyatakan pekerjaan selesai: jalankan `npm run typecheck` dan pastikan
tidak ada error baru di file yang diubah.
