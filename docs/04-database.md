# 04 — Database (Google Sheets)

## Spreadsheet

Satu spreadsheet (`GOOGLE_SPREADSHEET_ID`) berisi lima sheet. Buat otomatis dengan `npm run setup-sheets`.

## Aturan Umum

- Baris 1 = header; urutan kolom **harus sama** dengan `COLUMNS` di repository (dibaca per posisi).
- Kolom A = ID dengan awalan per sheet, dibuat aplikasi.
- Semua nilai string; tanggal ISO 8601 UTC.
- Penulisan memakai `valueInputOption: RAW` (teks berawalan `=` tidak dieksekusi sebagai formula).
- Data tidak dihapus fisik: status `DELETED`.
- Admin **sebaiknya mengubah konten lewat panel admin**. Bila mengedit langsung di sheet, perubahan
  terbaca chatbot paling lama 60 detik kemudian.

### `kategori` — ID `KAT-000001`

| # | Kolom | Isi |
| --- | --- | --- |
| A | `kategori_id` | ID |
| B | `nama` | Nama kategori (maks. 80) |
| C | `deskripsi` | Keterangan singkat di card (maks. 200, boleh kosong) |
| D | `ikon` | `i-lucide-*` dari `shared/utils/icons.ts` |
| E | `urutan` | Angka; kosong = paling akhir. Diisi otomatis (kategori baru = paling akhir) dan diubah lewat seret-lepas di admin (K-17) |
| F | `status` | `ACTIVE` / `INACTIVE` / `DELETED` |
| G | `created_at` | — |
| H | `updated_at` | — |

```text
kategori_id	nama	deskripsi	ikon	urutan	status	created_at	updated_at
```

### `pertanyaan` — ID `FAQ-000001`

| # | Kolom | Isi |
| --- | --- | --- |
| A | `pertanyaan_id` | ID |
| B | `kategori_id` | Relasi ke `kategori` |
| C | `pertanyaan` | Teks card (maks. 200) |
| D | `jawaban` | Jawaban berformat sederhana (maks. 5.000) |
| E | `urutan` | Angka, per kategori. Otomatis paling akhir saat dibuat/pindah kategori; diubah lewat seret-lepas (K-17) |
| F | `status` | `ACTIVE` / `INACTIVE` / `DELETED` |
| G | `created_at` | — |
| H | `updated_at` | — |

```text
pertanyaan_id	kategori_id	pertanyaan	jawaban	urutan	status	created_at	updated_at
```

### `pengetahuan` — ID `PGT-000001`

| # | Kolom | Isi |
| --- | --- | --- |
| A | `pengetahuan_id` | ID |
| B | `judul` | Topik (maks. 150) |
| C | `isi` | Paragraf/daftar untuk AI (maks. 45.000; batas sel Sheets ±50.000) |
| D | `urutan` | Angka = urutan dibaca AI. Otomatis paling akhir saat dibuat; diubah lewat seret-lepas (K-17) |
| E | `status` | `ACTIVE` / `INACTIVE` / `DELETED` |
| F | `created_at` | — |
| G | `updated_at` | — |

```text
pengetahuan_id	judul	isi	urutan	status	created_at	updated_at
```

### `log_chat` — ID `LOG-<yyyymmddhhmmss>-<acak>`

Satu baris per pertanyaan peserta. Ditulis tanpa membaca sheet; feedback memperbarui kolom J–L baris itu, hanya sekali (penilaian berikutnya diabaikan).

| # | Kolom | Isi |
| --- | --- | --- |
| A | `log_id` | ID acak |
| B | `sesi_id` | ID acak browser peserta (untuk menghitung pengguna) |
| C | `jenis` | `FAQ` / `BEBAS` |
| D | `kategori_id` | Untuk FAQ / pertanyaan bebas yang cocok FAQ |
| E | `pertanyaan_id` | Sama seperti di atas |
| F | `pertanyaan` | Teks pertanyaan |
| G | `status` | `TERJAWAB` / `DIALIHKAN` / `GAGAL` / `BUKAN_PERTANYAAN` (tidak dihitung di statistik pertanyaan; baris lama bisa bernilai `SAPAAN`, artinya sama) |
| H | `model` | `faq`, `faq-cocok`, `cache`, `otomatis` (bukan pertanyaan, dibalas server tanpa AI; dulu `sapaan`), nama model Gemini, atau `semua-gagal` |
| I | `durasi_ms` | Lama memproses |
| J | `feedback` | `SUKA` / `TIDAK` / kosong. Untuk `model = faq-cocok`: jawaban peserta atas "Apakah sesuai?" |
| K | `created_at` | — |
| L | `updated_at` | — |

```text
log_id	sesi_id	jenis	kategori_id	pertanyaan_id	pertanyaan	status	model	durasi_ms	feedback	created_at	updated_at
```

### `admin` — ID `ADM-000001`

Dibuat lewat `npm run create-admin`. **Jangan bagikan sheet ini**; berisi hash kata sandi.

| # | Kolom | Isi |
| --- | --- | --- |
| A | `admin_id` | ID |
| B | `username` | Username login (huruf kecil, angka, `._-`, 3–50 karakter) |
| C | `nama` | Nama tampil |
| D | `password_hash` | bcrypt |
| E | `status` | `ACTIVE` / `DISABLED` |
| F | `last_login_at` | — |
| G | `created_at` | — |
| H | `updated_at` | — |

```text
admin_id	username	nama	password_hash	status	last_login_at	created_at	updated_at
```

### `masukan` — ID `MSK-<waktu>-<acak>`

Masukan dari peserta lewat tombol **Beri Masukan** (K-23). Ditambah dengan ID acak (seperti `log_chat`) tanpa
membaca seluruh sheet. **Tidak menyimpan IP, nama, maupun kontak.**

| # | Kolom | Isi |
| --- | --- | --- |
| A | `masukan_id` | ID |
| B | `pesan` | Isi masukan (maks. 1.000 karakter) |
| C | `penilaian` | `1` 😞 Kecewa · `2` 😐 Biasa · `3` 🙂 Puas · `4` 😃 Sangat puas · kosong = tidak menilai |
| D | `status` | `BARU` / `DIBACA` (otomatis saat admin membuka pesan) / `ARSIP` |
| E | `created_at` | — |
| F | `updated_at` | — |

```text
masukan_id	pesan	penilaian	status	created_at	updated_at
```

### `insight` — kunci tetap

Rangkuman AI terakhir (K-27). Satu baris per `kunci`, diperbarui di tempat. Boleh dihapus kapan saja (akan dibuat ulang).

| # | Kolom | Isi |
| --- | --- | --- |
| A | `kunci` | `statistik-7` / `statistik-30` / `statistik-90` / `masukan` |
| B | `isi` | JSON hasil rangkuman (sudah divalidasi & dibersihkan) |
| C | `jumlah_data` | Jumlah pertanyaan/masukan yang dirangkum |
| D | `tanda_data` | Penanda data (jumlah + waktu data terbaru) untuk mendeteksi data baru |
| E | `model` | Model Gemini yang dipakai |
| F | `created_at` | — |
| G | `updated_at` | Waktu rangkuman terakhir (dasar aturan 6 jam & jeda 5 menit) |

```text
kunci	isi	jumlah_data	tanda_data	model	created_at	updated_at
```

## Menambah Sheet Baru (checklist)

1. Tambahkan ke daftar `SHEETS` di `scripts/setup-sheets.ts`, lalu jalankan `npm run setup-sheets`.
2. Buat `server/repositories/<nama>.repository.ts` dengan `createTable('<sheet>', COLUMNS, '<PRE>')`.
3. Tambahkan tabelnya ke dokumen ini.
4. Perbarui [03-struktur-proyek.md](03-struktur-proyek.md).
