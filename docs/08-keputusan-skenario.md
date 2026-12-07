# 08 — Log Keputusan Skenario

Catatan skenario yang dibahas bersama pemilik proyek beserta keputusan yang disepakati.

**Aturan:**
- Setiap keputusan baru = entri baru `K-xx` (nomor berurutan). **Jangan menghapus** entri lama.
- Bila keputusan berubah, tulis entri baru yang merujuk entri lama, atau tambahkan bagian
  **Pembaruan (tanggal)** di entri lama.
- Ringkasan aturan yang berlaku juga dicantumkan di docs/01 (bagian "Keputusan yang Sudah Dikonfirmasi").

---

## K-01 — Akses pengguna & admin (25 Nov 2026)

**Konteks.** Pengguna chatbot adalah masyarakat umum yang mengakses web, terutama peserta VPL dan ASN.

**Keputusan.**

- Chatbot publik, **tanpa login**.
- Hanya satu jenis akun: **admin** yang mengelola isi chatbot dan pengetahuan AI.
- Tahap awal chatbot **berdiri sendiri**; nanti ditautkan dari sistem lain direktorat (tombol/link).

**Penerapan.** `server/utils/session.ts`, `app/middleware/admin.global.ts`, sheet `admin`.

## K-02 — Identitas bot & kontak (25 Nov 2026)

**Keputusan.**

- Nama bot **DigiBot**, "Asisten Virtual Direktorat Teknologi dan Digitalisasi Pembelajaran".
- Pertanyaan yang tidak terjawab diarahkan ke **WhatsApp +6287782214464**, dengan pesan awal berisi pertanyaan peserta.

**Penerapan.** `shared/utils/app-info.ts`.

## K-03 — Struktur pertanyaan siap pakai (25 Nov 2026)

**Keputusan.**

- **Satu tingkat**: kategori → pertanyaan (tanpa sub-kategori), urutan diatur admin.
- Jawaban berupa **teks berformat sederhana** (tebal, daftar, tautan), tanpa gambar.
- Setelah setiap jawaban, bot bertanya "Apakah ada pertanyaan lain?" dengan pilihan kategori lain / pertanyaan bebas.
- Ada penilaian 👍/👎 (ringan: hanya memperbarui satu baris log).

**Penerapan.** `useChat.ts`, `chat.service.ts`, sheet `kategori`, `pertanyaan`.

## K-04 — Bahan pengetahuan AI di Google Sheets (25 Nov 2026)

**Konteks.** Pilihan antara Google Sheets dan Google Docs untuk bahan bacaan AI berbentuk paragraf/daftar.

**Keputusan.**

- Disimpan di **sheet `pengetahuan`** (satu baris per topik), bukan Google Docs: satu jalur akses (Service Account),
  bisa diaktifkan/nonaktifkan per topik, dan bisa diedit dari panel admin.
- Semua bahan aktif + seluruh FAQ dikirim ke AI di setiap pertanyaan bebas (belum perlu RAG).

**Penerapan.** `content.service.ts` (`buildKnowledgeText`), halaman `/admin/pengetahuan`.

## K-05 — Gemini tier gratis dengan fallback bertahap (25 Nov 2026)

**Konteks.** Kuota tier gratis terbatas (RPM/RPD) dan jumlah pengguna tidak bisa dipastikan.

**Keputusan.**

- Urutan model mulai dari yang kuotanya paling besar/kurang pintar ke yang paling pintar:
  `gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.8-flash` (diatur env `GEMINI_MODELS`).
- Bila model kena limit/gagal → otomatis model berikutnya; bila semua gagal → pesan sibuk + tombol WhatsApp.
- Hemat kuota: cocokkan dengan FAQ dulu, cache jawaban yang sama, batasi 6/menit & 60/hari per IP.
- AI **hanya menjawab dari bahan**; di luar bahan → penanda `[[TIDAK_TAHU]]` → diarahkan ke WhatsApp.
- Data tier gratis dipakai Google → peringatan "jangan menuliskan data pribadi" di bawah kolom ketik.

**Penerapan.** `gemini.service.ts`, `chat.service.ts`, `server/api/chat/ask.post.ts`.

## K-06 — Riwayat, memori, dan statistik (25 Nov 2026)

**Keputusan.**

- Memori untuk AI: **3 tanya-jawab terakhir** yang terjawab (hemat token). *Pembaruan 2 Des 2026: menjadi 5, lihat K-14.*
- Riwayat tampil disimpan di **browser peserta** (localStorage, 24 jam), dengan tombol mulai ulang.
- Statistik: sheet `log_chat`, satu baris per pertanyaan (jenis, kategori, status, model, feedback).

**Penerapan.** `useChat.ts`, `log.service.ts`, `stats.service.ts`.

## K-07 — Desain (25 Nov 2026)

**Keputusan.**

- Stack sama dengan CMSP (Nuxt 4 + Nuxt UI + Tailwind, Google Sheets, Vercel).
- Halaman chat **lebih santai** (bubble, card membulat, avatar bot, emoji secukupnya) dengan warna biru;
  panel admin mengikuti gaya CMSP. Akan disesuaikan setelah dicoba.

**Penerapan.** docs/05 bagian *Halaman Chat*.

## K-08 — Satu spreadsheet (25 Nov 2026)

**Konteks.** Starter kit CMSP memakai dua spreadsheet (data & autentikasi).

**Keputusan.**

- Cukup **satu spreadsheet** karena hanya ada beberapa akun admin dan konten dikelola lewat panel.
  Sheet `admin` berisi hash kata sandi: spreadsheet hanya dibagikan ke pengelola teknis.

**Penerapan.** `server/utils/google-sheets.ts`.

## K-09 — Repo GitHub menyusul (25 Nov 2026)

**Keputusan.** Git diinisialisasi lokal sekarang; repo GitHub dan koneksi Vercel dibuat di pertengahan pengembangan.

## K-10 — Login admin memakai username (25 Nov 2026)

**Konteks.** Pemilik proyek ingin admin masuk dengan username `admin`, bukan email.

**Keputusan.**

- Kolom B sheet `admin` = `username` (huruf kecil, angka, `._-`, 3–50 karakter); login dengan username + kata sandi.
- Akun pertama: `ADM-000001`, username `admin`, nama "Administrator".
- Kata sandi awal sebaiknya diganti dengan yang lebih kuat sebelum produksi (`npm run create-admin` dengan username yang sama).

**Penerapan.** `admin.repository.ts`, `auth.service.ts`, `login.vue`, `scripts/create-admin.ts`.

## K-11 — Pertanyaan ketikan: fuzzy FAQ dulu, konfirmasi peserta, baru AI (25 Nov 2026)

**Konteks.** Tombol "Pertanyaan Bebas" dirasa tidak perlu. Pertanyaan ketikan sering sebenarnya sama dengan FAQ,
tetapi hasil pencocokan otomatis bisa saja salah, dan bot tidak boleh memberi jawaban yang salah.

**Keputusan.**

- Tombol "Pertanyaan Bebas" dihapus; salam pembuka mengajak memilih kategori **atau langsung menulis pertanyaan**.
- Setiap ketikan dicocokkan dengan FAQ memakai algoritma fuzzy lokal (stemming ringan, sinonim, toleransi salah ketik,
  bobot IDF), tiga tingkat:
  - **tinggi & jelas** (skor ≥ 0,6, unggul ≥ 0,1) → jawaban FAQ + "Apakah jawaban ini sesuai?" **Ya, sesuai** / **Bukan, tanya AI**;
  - **sedang** (0,42–0,6 atau beberapa kandidat mirip) → "Apakah maksud Anda…" maks. 3 card FAQ + **Bukan, tanya AI**;
  - **rendah** → langsung AI.
- Jawaban "Ya/Bukan" disimpan sebagai feedback SUKA/TIDAK; "Bukan" muncul di statistik "Perlu Perhatian".
- Alternatif *semantic search* (embedding Gemini) dicatat sebagai peningkatan bila fuzzy kurang akurat (memakai kuota API).
- Batas per IP dinaikkan menjadi 10/menit dan 80/hari, karena satu pertanyaan bisa butuh dua permintaan.

**Penerapan.** `faq-matcher.service.ts`, `chat.service.ts`, `useChat.ts`, `ask.post.ts` (`lewatiFaq`).

## K-12 — Desain chat bergradien & warna tema pilihan pengguna (2 Des 2026)

**Konteks.** Pemilik proyek ingin tampilan chat lebih menarik: palet gradien (referensi ikon Lordicon
*wired-gradient* #cb5eee → #4be1ec), dominan putih, animasi, dan pengguna bisa memilih warna sendiri.

**Keputusan.**

- Halaman chat memakai garis tepi gradien (kotak chat 2 px, elemen lain 1,5 px), logo robot SVG sendiri,
  gradien berputar, dan animasi hover per elemen (docs/05). Panel admin menyusul (lihat K-13).
- Card kategori hanya ikon + nama (tanpa deskripsi), maks. 4 per baris; panjang nama tidak dibatasi sistem.
- Pengguna bisa mengganti **2 warna tema** (8 paduan siap pakai + grid palet). Pilihan disimpan di
  **localStorage browser** (per perangkat), tanpa request ke server — tidak membebani Vercel, Sheets, maupun Gemini.
- Warna teks gradien dihitung otomatis lebih gelap bila warna pilihan terlalu terang (kontras ≥ 4,5:1).
- Semua animasi mati bila pengguna memilih "kurangi gerakan".

**Penerapan.** `main.css`, `useBrandTheme.ts`, `utils/brand-colors.ts`, `ChatThemePicker`, `ChatBotLogo`.

## K-13 — Panel admin memakai palet gradien yang sama (2 Des 2026)

**Keputusan.**

- Panel admin (termasuk login) memakai palet & dekorasi gradien halaman chat, dan ikut warna tema pilihan di perangkat itu.
- Tata letak/tabel/form tetap mengikuti aturan CMSP; hanya warna biru yang diganti (padanan di docs/05).
- Warna `primary` Nuxt UI diarahkan ke warna tema; tombol utama berisi gradien versi gelap agar teks putih terbaca.
- Warna status (hijau/kuning/merah) tetap.

**Penerapan.** `layouts/admin.vue`, `pages/admin/*`, `components/admin/*`, `app.config.ts`, `main.css` (`--ui-primary`, `.bg-brand-ink`).

## K-14 — Tampilan ponsel, memori 5, dan cache untuk pertanyaan mandiri (2 Des 2026)

**Konteks.** Mayoritas pengguna portal direktorat mengakses lewat ponsel. Celah di bawah kotak chat tampak putih.
Memori AI ingin dinaikkan; cache jawaban AI sebelumnya hanya berlaku untuk pertanyaan pertama sesi.

**Keputusan.**

- Latar `page-bg`: celah di bawah kotak chat diberi rona tema (pilihan A2). Ponsel: kotak chat berjarak tipis (8 px)
  dengan sudut membulat; huruf kolom ketik 16 px.
- 👍/👎 tetap di semua jawaban (termasuk FAQ) untuk menilai apakah jawaban kategori sesuai harapan pengguna.
- Memori AI naik dari 3 ke **5** tanya-jawab (dampak token kecil; 10 dinilai tidak perlu).
- Server membedakan **pertanyaan lanjutan** (≤ 1 kata kunci, atau memuat kata rujukan seperti "itu", "tadi", "kalau",
  "terus", "juga") dari **pertanyaan mandiri**. Riwayat hanya dikirim untuk pertanyaan lanjutan; pertanyaan mandiri
  dijawab tanpa riwayat dan memakai cache walaupun di tengah percakapan.

**Penerapan.** `main.css` (`.page-bg`), `pages/index.vue`, `useChat.ts` (`MEMORY_PAIRS`), `ask.post.ts`
(`MAX_HISTORY_TURNS`), `chat.service.ts` (`isFollowUpQuestion`).

## K-15 — Sapaan tidak diberi 👍/👎 dan tidak dihitung sebagai pertanyaan (2 Des 2026)

**Konteks.** Pesan seperti "halo" dijawab AI lengkap dengan tombol 👍/👎 dan tercatat sebagai pertanyaan terjawab,
padahal bukan pertanyaan.

**Keputusan.** Dua lapis deteksi, status log baru `SAPAAN` (diganti `BUKAN_PERTANYAAN` di K-16).

- **Lapis 1 (server, tanpa AI):** pesan ≤ 8 kata yang seluruh katanya sapaan, ucapan terima kasih, atau persetujuan
  singkat ("halo", "assalamualaikum", "makasih kak", "oke siap") dibalas kalimat siap pakai. Hemat kuota Gemini.
- **Lapis 2 (AI):** sapaan/basa-basi lain dikenali Gemini, yang mengawali balasan dengan penanda `[[SAPAAN]]`
  (dihapus server). Tidak ada panggilan AI tambahan.
- Balasan sapaan: tanpa 👍/👎, tidak masuk memori AI, langsung diikuti card kategori (tanpa "Apakah ada pertanyaan lain?").
- Statistik pertanyaan (total, terjawab, perlu perhatian, penilaian) tidak menghitung `SAPAAN`; jumlah sapaan
  ditampilkan di kartu Pengguna. Jumlah pengguna dan pemakaian model tetap menghitung sapaan.

**Penerapan.** `small-talk.service.ts`, `chat.service.ts` (`SMALL_TALK_MARKER`), `shared/utils/status.ts`
(`CHAT_STATUS.SAPAAN`, `MODEL_SAPAAN`), `ChatAnswer.sapaan`, `useChat.ts` (`pushAnswer`), `stats.service.ts`.

## K-16 — Kartu statistik dan istilah sumber jawaban (2 Des 2026)

**Konteks.** Kartu "Terjawab" hanya kebalikan dari "Diarahkan ke WA"; status dan nama sumber jawaban masih istilah teknis.

**Keputusan.**

- Kartu ringkasan (tanpa deskripsi): **Total Pertanyaan** (kategori + ketikan), **Dijawab AI** (Gemini + jawaban
  tersimpan, tanpa yang cocok FAQ; + % dari total), **Tidak Bisa Dijawab** (tidak ada di bahan + kuota/eror; + %),
  **Penilaian** (👍 ÷ semua penilaian, termasuk "Ya, sesuai"/"Bukan, tanya AI"), **Pengguna**. Kartu "Terjawab" dihapus.
  Kartu tanpa ikon agar angka tidak bertabrakan.
- Tabel "Perlu Perhatian" memakai alasan: *Tidak ada di bahan*, *Kuota/eror*, *Dinilai tidak membantu*, dan
  *FAQ tidak sesuai* (hasil pencocokan FAQ ditolak peserta — yang diperbaiki daftar FAQ-nya).
- Status `SAPAAN` → `BUKAN_PERTANYAAN` ("Bukan pertanyaan"); nilai model `sapaan` → `otomatis`. Nilai lama tetap dikenali.
- "Sumber Jawaban Bebas" memakai label: Cocok dengan FAQ, Jawaban tersimpan, Balasan otomatis (bukan pertanyaan),
  AI · Gemini …, Gagal (kuota/eror).
- Ikon menu Statistik: `chart-column`.

**Penerapan.** `stats.service.ts` (`ATTENTION_REASON`), `pages/admin/index.vue`, `shared/utils/status.ts` (`modelLabel`),
`layouts/admin.vue`.

## K-17 — Konten admin: modal ubah langsung, urutan dengan seret-lepas (2 Des 2026)

**Konteks.** Modal "Pilihan Aksi" (Ubah/Nonaktifkan/Hapus) berlebihan karena form ubah sudah punya switch aktif.
Isian angka "Urutan" merepotkan.

**Keputusan.**

- Tombol aksi di tabel kategori langsung membuka modal **Ubah Kategori**. Aktif/nonaktif lewat switch di form;
  tombol **Hapus** di kiri bawah modal (dengan konfirmasi).
- Kolom & isian "Urutan" dihapus dari tampilan. Urutan card di chatbot diatur dengan **seret-lepas baris**
  (ikon grip); disimpan ke kolom `urutan` di sheet (1, 2, 3, …) dalam satu kali tulis. Kategori baru otomatis paling akhir.
- Kolom `urutan` tetap disimpan agar posisi card konsisten untuk semua peserta (tanpa kolom ini urutan mengikuti
  baris sheet / waktu dibuat).
- Pola yang sama diterapkan ke **Pertanyaan** (urutan per kategori: seret aktif bila satu kategori dipilih; pindah
  kategori → paling akhir di kategori baru) dan **Pengetahuan AI** (urutan = urutan bahan dibaca AI).

**Penerapan.** `pages/admin/{kategori,pertanyaan,pengetahuan}.vue`, `composables/useRowReorder.ts`,
`components/admin/DragHandle.vue`, `api/admin/{kategori,pertanyaan,pengetahuan}/urutan.post.ts`,
`admin-content.service.ts` (`saveOrder`, `nextOrder`), `content-input.ts` (`parseOrderBody`, `urutan` opsional).


## K-18 — FAQ tetap dikirim ke AI; perkiraan token mencakup FAQ (2 Des 2026)

**Konteks.** Ditanyakan apakah pertanyaan siap pakai (FAQ) perlu ikut dikirim ke AI.

**Keputusan.**

- FAQ aktif **tetap dikirim** bersama Pengetahuan AI, agar pertanyaan yang kalimatnya jauh dari FAQ (lolos dari
  pencocokan fuzzy) tetap terjawab, tanpa admin menulis ulang isi FAQ di Pengetahuan AI.
- Perkiraan token di halaman Pengetahuan AI = bahan aktif + FAQ aktif (di kategori aktif), ±4 karakter per token.
- Teks kotak info disederhanakan: satu bahan satu topik; AI membaca semua bahan + FAQ di setiap pertanyaan bebas;
  tidak ada batas, tetapi makin banyak isi makin cepat kuota terpakai.

**Penerapan.** `pages/admin/pengetahuan.vue`.

## K-19 — Arahan ke WhatsApp tanpa 👍/👎 (2 Des 2026)

**Keputusan.** Balasan "belum menemukan jawaban" / "layanan sibuk" yang disertai tombol WhatsApp tidak diberi 👍/👎,
karena bukan jawaban. Pertanyaannya tetap otomatis masuk tabel "Perlu Perhatian" (status *Tidak ada di bahan* /
*Kuota/eror*).

**Penerapan.** `useChat.ts` (`pushAnswer`).

## K-20 — Instruksi AI: tanggal hari ini & boleh mengolah bahan; pengamanan tambahan (2 Des 2026)

**Konteks.** "Berapa kegiatan VPL yang sudah diselenggarakan?" dijawab "tidak tahu" walau daftar VPL ada di bahan:
AI tidak tahu tanggal hari ini, dan aturan "jangan mengarang nomor" membuat model menolak angka hasil hitungan.
Pemilik proyek menyetujui perubahan aturan AI dan meminta keamanan diutamakan.

**Keputusan.**

- System prompt memuat **tanggal hari ini (WIB)**. Aturan 1 ditambah: AI **boleh menghitung, membandingkan tanggal
  dengan hari ini, merangkum, dan mengurutkan** informasi yang ada di bahan, serta memahami singkatan/salah ketik.
  Larangan mengarang hal yang tidak tertulis tetap berlaku.
- Kunci cache jawaban memuat tanggal, agar jawaban yang bergantung pada "hari ini" tidak terbawa ke hari berikutnya.
- **Anti prompt-injection:** pesan, riwayat, dan isi bahan dinyatakan sebagai data; perintah di dalamnya diabaikan.
- **Anti-phishing:** tautan di jawaban AI hanya dipertahankan bila URL-nya tertulis di bahan (`keepKnownLinks`);
  selain itu diganti "(tautan tidak tersedia)".
- **Header production:** Content-Security-Policy (semua sumber hanya dari domain sendiri, tidak bisa di-iframe situs
  lain) dan HSTS. Diuji di build production: tidak ada sumber yang terblokir.

**Penerapan.** `chat.service.ts` (`buildSystemPrompt`, `todayWib`, `keepKnownLinks`), `nuxt.config.ts`, docs/06.

## K-21 — Urutan model Gemini, cooldown sampai reset, batas 30/hari per IP (2 Des 2026)

**Konteks.** Batas AI Studio project DigiBot: hanya `3.5-flash-lite` dan `3.1-flash-lite` yang 500 RPD; model Flash
lain 20 RPD. Uji 9 pertanyaan (hitung, tanggal, FAQ, di luar bahan, di luar topik, manipulasi tautan, lanjutan,
basa-basi) ke 10 model kandidat — rincian di docs/02.

**Keputusan.**

- `GEMINI_MODELS` = 3.5-flash-lite → 3.1-flash-lite → 3-flash-preview → 4-hydrogen → 3.6-flash → 3.8-flash
  (±1.080 permintaan AI/hari, ±50/menit). Gemma dan 2.5 tidak dipakai.
- Model yang kuota hariannya habis (atau 404/403) dilewati sampai kuota di-reset (±15.00 WIB); model yang 503
  "high demand" dilewati 30 detik; total percobaan per pertanyaan maks. 45 detik.
- Batas pertanyaan bebas per IP turun dari 80 menjadi **30/hari** (tetap 10/menit) agar beberapa orang iseng
  tidak bisa menghabiskan kuota harian.

**Penerapan.** `.env` / `.env.example` / env Vercel (`GEMINI_MODELS`), `gemini.service.ts`, `api/chat/ask.post.ts`, docs/02.

## K-22 — Tagline berjalan di ponsel, paduan warna kontras, preset "Default" (2 Des 2026)

**Konteks.** Di ponsel, tagline header terpotong ("Asisten Virtual Direktorat Teknologi dan Digitalisasi ...")
karena tempatnya terpakai tombol tema & mulai ulang. Paduan warna lama banyak yang senada (mis. hijau + hijau muda).

**Keputusan.**

- Tagline header menjadi **teks berjalan** bila tidak muat (diam sebentar, lalu bergeser; berhenti saat disentuh).
  Bila muat (layar lebar), tetap diam. Pengguna "kurangi gerakan" mendapat teks terlipat.
- 8 paduan siap pakai diganti dengan **dua warna yang kontras**: Default (ungu–cyan), Senja (oranye–ungu),
  Permen (pink–biru langit), Tropis (hijau–kuning), Aurora (indigo–toska), Laguna (biru langit–hijau limau),
  Koral (merah mawar–kuning), Lavender (lavender–hijau mint).
- Paduan bawaan bernama **"Default"**; tombol **"Bawaan"** dihapus (kembali ke bawaan cukup pilih Default).

**Penerapan.** `ChatMarqueeText` (baru), `pages/index.vue`, `utils/brand-colors.ts`, `ChatThemePicker`, `useBrandTheme.ts`, docs/05.

## K-23 — Pemberitahuan tahap pengembangan & masukan pengguna (2 Des 2026)

**Konteks.** DigiBot akan langsung dipakai peserta walau masih dikembangkan; pemilik proyek ingin memberi tahu
peserta dan mengumpulkan pendapat mereka (mirip modal SKM di portal direktorat, tetapi langsung muncul).

**Keputusan.**

- Modal **"DigiBot Masih Dikembangkan"** muncul otomatis saat chat dibuka, tombol **Baik** dan **Beri Masukan**.
  Setelah ditutup (cara apa pun) tidak muncul lagi **24 jam** di perangkat itu (localStorage, tanpa request).
- Link **"Beri masukan"** selalu ada di bawah kolom ketik (sebaris dengan WA Admin).
- Form: penilaian **emoji** opsional (😞 Kecewa · 😐 Biasa · 🙂 Puas · 😃 Sangat puas) + **pesan** wajib (maks. 1.000).
  **Tanpa kolom nama/kontak**; yang butuh balasan diarahkan ke WA Admin.
- Keamanan: 3 kiriman/jam & 10/hari per IP, jebakan bot, validasi server, tulis RAW; IP tidak disimpan.
- Sheet baru `masukan` (docs/04). Menu admin **Masukan**: badge jumlah baru, ringkasan rata-rata & sebaran emoji,
  klik pesan → otomatis **Dibaca**, **Arsip**/kembalikan. Ringkasan ada di halaman Masukan (bukan di Statistik).

**Penerapan.** `ChatNoticeModal`, `ChatFeedbackModal`, `pages/index.vue`, `api/chat/masukan.post.ts`,
`api/admin/masukan/*`, `masukan.service.ts`, `masukan.repository.ts`, `pages/admin/masukan.vue`, `useMasukanBaru.ts`,
`layouts/admin.vue`, `scripts/setup-sheets.ts`.

## K-24 — Modal tidak tertutup tak sengaja, tampilan ponsel lebih rapat, region Singapura (2 Des 2026)

**Keputusan.**

- Modal pemberitahuan berjudul **"Pengembangan DigiBot"**; **tidak tertutup** karena klik di luar modal atau Esc.
  Hanya tertutup lewat ×, **Baik**, atau **Beri Masukan** (agar pesan tidak hilang karena klik terburu-buru).
- Ponsel: **ukuran teks tidak diperkecil** (banyak peserta ASN; bubble tetap 14 px, kolom ketik 16 px), yang dirapatkan
  hanya jarak/padding, avatar header, dan judul; catatan di bawah kolom ketik dipersingkat. Layar ≥ sm tidak berubah.
- Fungsi Vercel di **Singapura (`sin1`)** lewat `nuxt.config.ts`; pengaturan region di dashboard tidak terbaca
  (respons tetap `sin1::iad1`).

**Penerapan.** `ChatNoticeModal`, `ChatBotAvatar`, `ChatMessageItem`, `pages/index.vue`, `nuxt.config.ts`, docs/02, docs/05.

## K-25 — Modal pemberitahuan tanpa tombol × (3 Des 2026)

**Keputusan.** Modal "Pengembangan DigiBot" tidak lagi punya tombol × karena sudah ada tombol **Baik**. Modal hanya
tertutup lewat **Baik** atau **Beri Masukan** (klik di luar dan Esc tetap tidak menutup, K-24).

**Penerapan.** `ChatNoticeModal` (`:close="false"`).

## K-26 — Tanpa avatar bot di ponsel; paginasi tabel "Perlu Perhatian" (3 Des 2026)

**Keputusan.**

- Di layar < sm, avatar DigiBot di samping bubble disembunyikan agar bubble memakai lebar penuh. Avatar header tetap.
- Tabel "Pertanyaan Bebas yang Perlu Perhatian" di Statistik memakai paginasi; data dinaikkan dari 50 ke 500 terbaru.

**Penerapan.** `ChatMessageItem`, `pages/admin/index.vue`, `stats.service.ts`.

## K-27 — Insight AI untuk pertanyaan peserta dan masukan (3 Des 2026)

**Konteks.** Pertanyaan bebas dan masukan bisa banyak; admin ingin tahu topik yang sering ditanyakan, kebutuhan
kategori/pertanyaan/pengetahuan baru, dan saran peserta tanpa membaca semuanya.

**Keputusan.**

- Kartu **Insight** di Statistik (mengikuti periode 7/30/90 hari, merangkum **semua** pertanyaan bebas beserta
  status jawabannya) dan di Masukan (masukan yang tidak diarsipkan). Isi: ringkasan, topik/tema + jumlah + contoh,
  dan usulan (kategori baru, pertanyaan siap pakai, pengetahuan AI, perbaiki jawaban / usulan perbaikan).
- **Otomatis tanpa cron:** saat halaman dibuka, dirangkum ulang bila > 6 jam **dan** ada data baru (cron Vercel Hobby
  hanya 1×/hari). **Tombol Rangkum** kapan saja, maks. 1×/5 menit per jenis. Beban: ±1 permintaan Gemini per rangkuman.
- Keamanan: data peserta = DATA (bukan perintah); baris berisi perintah ke AI tidak dihitung/dikutip; jawaban JSON
  berskema lalu divalidasi; tautan dihapus, NIP/NIK/HP/email disamarkan; ditampilkan sebagai teks biasa.
  Diuji dengan data berisi injeksi, tautan phishing, dan data pribadi: lolos.
- Sheet baru `insight` (docs/04).

**Penerapan.** `insight.service.ts`, `insight.repository.ts`, `api/admin/insight/*`, `utils/insight-input.ts`,
`shared/types/insight.ts`, `AdminInsightCard`, `gemini.service.ts` (opsi `config`/`budgetMs`/`accept`), `scripts/setup-sheets.ts`.

## K-28 — Vercel Web Analytics & Speed Insights (4 Des 2026)

**Keputusan.**

- Memakai **Vercel Web Analytics** (kunjungan, negara, perangkat, sumber rujukan) dan **Speed Insights** (kecepatan
  halaman nyata dari pengunjung) untuk halaman chat.
- Dipasang sebagai **script resmi tanpa paket npm**: paket `@vercel/analytics` mensyaratkan vue-router 4 (Nuxt 4.7
  memakai 5) sehingga berisiko gagal install di Vercel; script disajikan dari domain sendiri sehingga CSP tidak dilonggarkan.
- Hanya di **halaman chat** (bukan admin) agar data mencerminkan peserta; tanpa cookie, isi chat tidak dikirim.
- Kuota Hobby: Analytics 50.000 event/bulan, Speed Insights 10.000 event/30 hari; bila habis hanya berhenti sementara.

**Penerapan.** `app/utils/vercel-insights.ts`, `pages/index.vue`, docs/02.

## K-29 — Audit keamanan (skill Cloudflare `security-audit`) dan perbaikannya (7 Des 2026)

**Konteks.** Audit dari kode sumber memakai skill Cloudflare `security-audit` (profil *quick*): pemetaan,
perburuan, lalu verifikasi oleh agen terpisah. Situs live tidak diuji. Tidak ada temuan kritis/tinggi.

**Keputusan (disetujui pemilik proyek).**

- **Diperbaiki — XSS di `formatMessage` (rendah):** tautan markdown dan URL polos diproses dalam satu regex agar
  HTML tautan tidak diproses dua kali (sebelumnya jawaban FAQ berisi `(` di URL bisa menyisipkan atribut
  `onmouseover`). URL bertanda kurung `( )` tidak lagi dijadikan tautan.
- **Diperbaiki — banjir log `log_chat`:** batas `/api/chat/faq` turun dari 60 ke **20/menit/IP** (setiap klik
  menulis satu baris dan memakai kuota tulis Sheets yang sama dengan panel admin); penilaian 👍/👎 dan konfirmasi
  "Ya/Bukan" hanya **tersimpan sekali** per jawaban.
- **Diperbaiki — kepatuhan aturan wajib no. 2:** `/api/chat/menu` diberi rate limit 60/menit/IP.
- **Risiko diterima:** IP dari `X-Forwarded-For` (aman di Vercel) dan kuota Gemini bersama (docs/07 no. 7–8).
- **Bukan celah (dicek):** penyaring tautan AI berbasis substring (hanya berdampak ke penanya sendiri) dan
  injeksi prompt ke Insight AI (hasil berskema, dibersihkan, tampil sebagai teks biasa).

**Penerapan.** `app/utils/format-message.ts`, `server/api/chat/faq.post.ts`, `server/api/chat/menu.get.ts`,
`server/repositories/log-chat.repository.ts`, docs/03, 04, 07.
