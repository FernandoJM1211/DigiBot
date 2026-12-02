# 01 — Gambaran Sistem

## Apa Ini?

DigiBot adalah chatbot publik milik Direktorat Teknologi dan Digitalisasi Pembelajaran. Pengguna umum
(peserta VPL, ASN, dan siapa pun yang mengakses web) bisa bertanya tanpa login. Pertanyaan umum dijawab
dari **daftar pertanyaan siap pakai** yang disusun admin. Pertanyaan lain bisa diketik bebas dan dijawab
**AI (Gemini)**, yang hanya membaca bahan pengetahuan dari admin. Bila bot tidak bisa menjawab, peserta
diarahkan ke WhatsApp admin.

Untuk tahap awal chatbot berdiri sendiri. Nanti akan ditautkan dari sistem lain milik direktorat
(berupa tombol/link).

## Istilah

| Istilah | Arti |
| --- | --- |
| Kategori | Kelompok pertanyaan (mis. VPL), tampil sebagai card di awal chat |
| Pertanyaan siap pakai / FAQ | Pertanyaan + jawaban yang disiapkan admin; tampil sebagai card |
| Pertanyaan bebas | Pertanyaan yang diketik peserta; dijawab AI |
| Pengetahuan AI | Bahan bacaan (paragraf/daftar) yang diisi admin untuk AI |
| Fallback model | Bila model Gemini pertama kena limit/gagal, otomatis mencoba model berikutnya |

## Pengguna

| Pengguna | Login | Tugas |
| --- | --- | --- |
| Peserta (publik) | Tidak | Bertanya lewat card atau pertanyaan bebas, menilai jawaban 👍/👎 |
| Admin | Ya (`/admin/login`) | Mengelola kategori, pertanyaan, pengetahuan AI; melihat statistik |

## Alur Chat

```mermaid
flowchart TD
    A["Peserta membuka chatbot"] --> B["DigiBot menyapa (pagi/siang/sore/malam)<br/>+ card kategori"]
    B --> C{"Pilihan peserta"}
    C -- Kategori --> D["Card pertanyaan di kategori itu"]
    D --> E["Jawaban siap pakai + 👍/👎"]
    C -- "Mengetik pertanyaan" --> F{"Kemiripan dengan FAQ (fuzzy)"}
    F -- "Tinggi & jelas" --> K["Jawaban FAQ +<br/>'Apakah sesuai?' Ya / Bukan, tanya AI"]
    F -- "Sedang / beberapa mirip" --> L["'Apakah maksud Anda...'<br/>maks. 3 card FAQ + Bukan, tanya AI"]
    F -- Rendah --> G["AI Gemini membaca FAQ + pengetahuan"]
    K -- Ya --> J
    K -- "Bukan" --> G
    L -- "Pilih card" --> E
    L -- "Bukan" --> G
    G -- "Ada di bahan" --> H["Jawaban AI + 👍/👎"]
    G -- "Tidak ada / semua model gagal" --> I["Maaf + tombol WhatsApp admin"]
    E --> J["Apakah ada pertanyaan lain?<br/>Pertanyaan kategori ini lain · Kategori Lain"]
    H --> J
    I --> J
    J --> C
```

## Rincian

**A. Salam pembuka** ✅
- Salam menurut jam perangkat: pagi (04–10), siang (11–14), sore (15–17), malam.
- Card kategori aktif yang punya pertanyaan aktif. Tidak ada tombol "Pertanyaan Bebas":
  semua yang diketik peserta adalah pertanyaan bebas (K-11).

**B. Pertanyaan siap pakai** ✅
- Satu tingkat: kategori → pertanyaan (tanpa sub-kategori).
- Urutan diatur admin (kolom `urutan`); status Aktif/Nonaktif/Dihapus.

**C. Pertanyaan bebas (AI)** ✅
- Instruksi AI memuat **tanggal hari ini (WIB)**; AI boleh menghitung/membandingkan tanggal/merangkum isi bahan,
  tetapi tidak mengarang. Tautan di jawaban AI hanya yang tertulis di bahan (K-20).
- Sapaan (K-15): pesan yang hanya berisi sapaan/terima kasih/"oke" dibalas server tanpa AI; sapaan lain dikenali AI
  lewat penanda `[[BUKAN_PERTANYAAN]]`. Balasannya tanpa 👍/👎, tidak masuk memori AI, dan langsung diikuti card kategori.
- Urutan: sapaan → pencocokan fuzzy dengan FAQ (`faq-matcher.service.ts`) → cache jawaban yang sama → Gemini dengan fallback model.
- Skor ≥ 0,6 dan unggul ≥ 0,1 dari kandidat kedua → jawaban FAQ + konfirmasi "Ya, sesuai" / "Bukan, tanya AI"
  (dicatat sebagai feedback SUKA/TIDAK). Skor 0,42–0,6 → maks. 3 saran FAQ. Di bawahnya → langsung AI.
- Memori: 5 tanya-jawab terakhir yang terjawab, **hanya dikirim untuk pertanyaan lanjutan** (mis. "kalau yang online?").
  Pertanyaan mandiri dijawab tanpa riwayat (hemat token) dan bisa diambil dari cache (K-14).
- Batas per IP: 10 permintaan/menit, 30/hari (K-21). Panjang maks. 500 karakter.
- Peringatan di bawah kolom ketik: jangan menuliskan data pribadi.

**D. Tidak terjawab** ✅
- Tombol WhatsApp ke +62 877-8221-4464 dengan pesan awal berisi pertanyaan peserta.

**E. Penilaian** ✅
- 👍/👎 di setiap jawaban (FAQ & AI), kecuali balasan bukan-pertanyaan dan arahan ke WhatsApp; tercatat di log.

**F. Riwayat** ✅
- Riwayat tampil disimpan di browser peserta (localStorage, 24 jam); tombol "Mulai ulang".

**G. Admin** ✅
- Statistik (7/30/90 hari): kartu Total Pertanyaan, Dijawab AI, Tidak Bisa Dijawab, Penilaian, Pengguna (K-16);
  kelola kategori, pertanyaan, pengetahuan AI.

## Status Data

| Data | Nilai | Arti |
| --- | --- | --- |
| Konten (kategori/pertanyaan/pengetahuan) | `ACTIVE` | Tampil / dibaca AI |
| | `INACTIVE` | Disembunyikan sementara |
| | `DELETED` | Dihapus (disembunyikan permanen, baris tetap ada) |
| Log `jenis` | `FAQ` / `BEBAS` | Card pertanyaan / diketik peserta |
| Log `status` | `TERJAWAB` | Dijawab FAQ atau AI |
| | `DIALIHKAN` | AI tidak menemukan jawaban → WA |
| | `GAGAL` | Semua model gagal / kuota habis → WA |
| | `BUKAN_PERTANYAAN` | Sapaan, terima kasih, "oke", basa-basi; tanpa 👍/👎, tidak dihitung di statistik pertanyaan |
| Log `feedback` | `SUKA` / `TIDAK` / kosong | Penilaian peserta |
| Admin `status` | `ACTIVE` / `DISABLED` | Boleh masuk / tidak |

## Keputusan yang Sudah Dikonfirmasi

| Topik | Keputusan |
| --- | --- |
| Akses | Publik tanpa login; hanya admin yang login (K-01) |
| Bot | Nama DigiBot; WA admin +6287782214464 (K-02) |
| Struktur FAQ | Satu tingkat kategori → pertanyaan; jawaban teks berformat sederhana (K-03) |
| Pertanyaan ketikan | Tanpa tombol Pertanyaan Bebas; dicocokkan fuzzy ke FAQ + konfirmasi peserta, baru AI (K-11) |
| Pengetahuan AI | Disimpan di Google Sheets, bukan Google Docs (K-04) |
| AI | Gemini tier gratis, fallback model bertahap, hanya menjawab dari bahan (K-05) |
| Riwayat & statistik | Memori AI 5 tanya-jawab (hanya pertanyaan lanjutan, K-14); riwayat di browser; log per pertanyaan di sheet (K-06) |
| Desain | Halaman chat lebih santai, admin mengikuti gaya CMSP (K-07) |

## Pertanyaan Terbuka

2. Domain/URL produksi dan sistem mana saja yang akan menautkan chatbot.
3. Perlukah fitur ekspor log / statistik ke Excel?
