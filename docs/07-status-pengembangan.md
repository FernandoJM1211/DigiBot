# 07 — Status Pengembangan

Legenda: ✅ selesai · 🚧 sebagian · ❌ belum. Per 25 Nov 2026.

## Peserta (publik)

| Fitur | Status | Catatan |
| --- | --- | --- |
| Salam pembuka sesuai jam + card kategori | ✅ | |
| Card pertanyaan per kategori → jawaban siap pakai | ✅ | |
| "Apakah ada pertanyaan lain?" + Kategori Lain | ✅ | Tombol Pertanyaan Bebas dihapus (K-11) |
| Pertanyaan bebas dengan Gemini + fallback model | ✅ | Diuji 25 Nov 2026: 3.5-flash-lite & 3.6-flash OK; 3.8-flash sempat 503 (high demand) → fallback menangani |
| Pencocokan fuzzy ketikan ↔ FAQ + konfirmasi / saran | ✅ | Ambang perlu dievaluasi dengan data nyata (lihat "Perlu Perhatian") |
| Cache jawaban AI (hemat kuota) | ✅ | |
| Memori 5 tanya-jawab (hanya pertanyaan lanjutan) + cache pertanyaan mandiri | ✅ | K-14 |
| Tombol WhatsApp bila tidak terjawab | ✅ | |
| Penilaian 👍/👎 | ✅ | Tidak muncul untuk balasan bukan-pertanyaan (K-15) dan arahan ke WhatsApp (K-19) |
| Deteksi sapaan (daftar kata + penanda AI) | ✅ | K-15 |
| Riwayat di browser + mulai ulang | ✅ | |
| Pemberitahuan "masih dikembangkan" + form masukan (emoji + pesan) | ✅ | K-23; muncul lagi 24 jam setelah ditutup |

## Admin

| Fitur | Status | Catatan |
| --- | --- | --- |
| Login / logout | ✅ | Akun dibuat via `npm run create-admin` |
| Kelola kategori | ✅ | Modal ubah langsung + hapus; urutan seret-lepas (K-17) |
| Kelola pertanyaan (+ pratinjau jawaban) | ✅ | Modal ubah langsung + hapus; urutan seret-lepas per kategori (K-17); tabel dikelompokkan per kategori, klik pertanyaan untuk melihat jawaban |
| Kelola pengetahuan AI (+ perkiraan token) | ✅ | Modal ubah langsung + hapus; urutan seret-lepas (K-17) |
| Statistik 7/30/90 hari | ✅ | Kartu & label diperbarui (K-16) |
| Kelola akun admin dari panel | ❌ | Sementara lewat script |
| Ekspor log | ❌ | Bisa langsung dari sheet `log_chat` |
| Masukan pengguna (badge baru, ringkasan emoji, arsip) | ✅ | K-23 |
| Insight AI pertanyaan peserta (Statistik) & masukan | ✅ | K-27; otomatis saat dibuka bila > 6 jam & ada data baru, tombol Rangkum |

## Known Issues / Utang Teknis

| # | Masalah | Dampak | Saran |
| --- | --- | --- | --- |
| 1 | Rate limit, cache konten/jawaban, dan cooldown model disimpan di memori **per instance** Vercel | Batas per IP bisa terlewati bila request tersebar ke beberapa instance; cooldown model tidak dibagi | Cukup untuk tahap awal; bila perlu pakai Vercel KV/Upstash |
| 2 | Perubahan konten terbaca instance lain paling lama 60 detik | Admin mungkin tidak langsung melihat perubahan di chat | Dijelaskan di docs/04 |
| 3 | Statistik membaca seluruh sheet `log_chat` | Lambat bila log mencapai puluhan ribu baris | Arsipkan log lama per tahun ke sheet lain |
| 4 | Sesi admin berupa cookie bertanda tangan (8 jam) | Admin yang dinonaktifkan tetap bisa masuk sampai sesi habis | Ganti `SESSION_SECRET` untuk memaksa semua keluar |
| 5 | Bahan pengetahuan dikirim utuh di setiap pertanyaan | Token per pertanyaan naik seiring bahan bertambah | Pantau di halaman Pengetahuan AI; RAG bila perlu |
| 6 | Belum ada pengujian tampilan di browser oleh asisten | — | Pemilik proyek mencoba setelah setup |
| 7 | Rate limit membaca IP dari `X-Forwarded-For` (K-29) | Aman di Vercel (header ditimpa Vercel); bisa dipalsukan bila pindah hosting | Saat pindah hosting, ambil IP dari header tepercaya platform |
| 8 | Kuota Gemini tier gratis dipakai bersama semua peserta + Insight (K-29) | Beberapa IP iseng bisa menghabiskan kuota harian → pertanyaan bebas "sibuk" sampai reset ±15.00 WIB | Diterima; card FAQ & WhatsApp tetap jalan. Pantau di AI Studio |

## Urutan Pengerjaan Berikutnya

1. Setup kredensial (Service Account, spreadsheet, API key Gemini) lalu uji alur lengkap.
2. ~~Cek batas RPM/RPD di AI Studio~~ ✅ selesai 2 Des 2026 (K-21).
3. Isi konten asli (kategori, pertanyaan, pengetahuan).
4. Repo GitHub + deploy Vercel.
5. Penyesuaian desain setelah dicoba pengguna.
