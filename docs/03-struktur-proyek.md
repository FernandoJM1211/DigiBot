# 03 — Struktur Proyek

Perbarui file ini setiap menambah folder, halaman, endpoint, service, atau repository.

## Folder Utama

| Folder | Fungsi |
| --- | --- |
| `app/pages/` | Halaman: `index.vue` (chat publik), `admin/*` (panel admin) |
| `app/layouts/` | `default` (chat, tanpa kerangka), `admin` (sidebar) |
| `app/components/chat/` | Komponen chat (`<ChatMessageItem>`, `<ChatBotAvatar>`, `<ChatTypingBubble>`) |
| `app/components/admin/` | Komponen admin (`<AdminPageHeader>`, `<AdminLoadState>`, ...) |
| `app/composables/` | `useChat`, `useBrandTheme`, `useAdmin`/`adminFetch`, `useAdminList`, `useTablePagination`, `useRowReorder` (seret-lepas urutan) |
| `app/utils/` | `formatMessage` (render aman), `brand-colors` (palet & warna teks kontras), `apiErrorMessage`, format tanggal/angka, tipe `TableAction` |
| `app/middleware/` | `admin.global.ts` — redirect login admin (bukan pengaman) |
| `server/api/chat/` | Endpoint publik chat |
| `server/api/admin/` | Endpoint admin (wajib `requireAdmin`) |
| `server/services/` | Logika bisnis |
| `server/repositories/` | Baca/tulis satu sheet |
| `server/utils/` | Sheets, sesi, tanda tangan HMAC, rate limit, validasi |
| `server/middleware/` | `origin-check.ts` — tolak request pengubah data dari origin lain |
| `shared/utils/` | Konstanta untuk app & server (identitas bot, status, ikon, batas input) |
| `shared/types/` | Tipe bersama (`chat.ts`) |
| `scripts/` | `setup-sheets.ts`, `create-admin.ts` |

## Komponen

| File | Tag | Fungsi |
| --- | --- | --- |
| `components/chat/MessageItem.vue` | `<ChatMessageItem>` | Bubble pesan + card kategori/pertanyaan/aksi + 👍/👎 + tombol WA |
| `components/chat/BotAvatar.vue` | `<ChatBotAvatar>` | Avatar DigiBot (sm/lg, titik online) |
| `components/chat/TypingBubble.vue` | `<ChatTypingBubble>` | Indikator "sedang mengetik" |
| `components/chat/BotLogo.vue` | `<ChatBotLogo>` | Logo robot SVG bergradien (kedip, miring saat hover) |
| `components/chat/ThemePicker.vue` | `<ChatThemePicker>` | Pemilih 2 warna tema (paduan siap pakai + grid palet) |
| `components/chat/MarqueeText.vue` | `<ChatMarqueeText>` | Teks satu baris yang berjalan bila tidak muat (tagline header di ponsel) |
| `components/chat/NoticeModal.vue` | `<ChatNoticeModal>` | Pemberitahuan "DigiBot masih dikembangkan" (muncul otomatis, disembunyikan 24 jam setelah ditutup; K-23) |
| `components/chat/FeedbackModal.vue` | `<ChatFeedbackModal>` | Form masukan: emoji (opsional) + pesan, dengan jebakan bot (K-23) |
| `components/admin/PageHeader.vue` | `<AdminPageHeader>` | Eyebrow + judul + deskripsi + slot tombol |
| `components/admin/LoadState.vue` | `<AdminLoadState>` | State loading / error / kosong |
| `components/admin/StatusBadge.vue` | `<AdminStatusBadge>` | Badge status konten |
| `components/admin/ConfirmDeleteModal.vue` | `<AdminConfirmDeleteModal>` | Konfirmasi hapus |
| `components/admin/DailyChart.vue` | `<AdminDailyChart>` | Grafik batang pertanyaan per hari |
| `components/admin/DragHandle.vue` | `<AdminDragHandle>` | Ikon pegangan seret-lepas urutan |
| `utils/vercel-insights.ts` | — | Script Vercel Web Analytics & Speed Insights (halaman chat, production saja; K-28) |
| `components/admin/InsightCard.vue` | `<AdminInsightCard>` | Insight AI (`jenis` statistik/masukan): ringkasan, topik/tema, usulan; otomatis > 6 jam + tombol Rangkum (K-27) |
| `components/TableActionModal.vue` | `<TableActionModal>` | Modal pilihan aksi baris tabel (cadangan; halaman konten kini langsung ke form, K-17) |
| `components/TablePagination.vue` | `<TablePagination>` | Footer paginasi tabel |

## Halaman

| Route | File | Fungsi |
| --- | --- | --- |
| `/` | `index.vue` | Chat DigiBot (publik) |
| `/admin/login` | `admin/login.vue` | Masuk admin |
| `/admin` | `admin/index.vue` | Statistik |
| `/admin/kategori` | `admin/kategori.vue` | Kelola kategori |
| `/admin/pertanyaan` | `admin/pertanyaan.vue` | Kelola pertanyaan siap pakai |
| `/admin/pengetahuan` | `admin/pengetahuan.vue` | Kelola bahan pengetahuan AI |
| `/admin/masukan` | `admin/masukan.vue` | Masukan pengguna: ringkasan penilaian, baca (otomatis Dibaca), arsip |

Halaman `/admin/**` dirender di sisi klien saja (`routeRules` `ssr: false`).

## API

| Method & Path | Akses | Fungsi |
| --- | --- | --- |
| `GET /api/chat/menu` | Publik, 60/menit/IP | Kategori + pertanyaan aktif (tanpa jawaban) |
| `POST /api/chat/faq` | Publik, 20/menit/IP | Jawaban card pertanyaan `{ pertanyaanId, sesiId }` |
| `POST /api/chat/ask` | Publik, 10/menit & 30/hari/IP | Pertanyaan ketikan `{ pertanyaan, riwayat, sesiId, lewatiFaq }` → `tipe: faq / saran / ai` |
| `POST /api/chat/feedback` | Publik, 30/menit/IP | Penilaian `{ logId, logRef, feedback }`; hanya tersimpan sekali per jawaban |
| `POST /api/chat/masukan` | Publik, 3/jam & 10/hari/IP | Masukan `{ pesan, penilaian?, website }` (`website` = jebakan bot) |
| `POST /api/admin/login` | Publik, 10/15 menit/IP | Masuk |
| `POST /api/admin/logout` | — | Keluar |
| `GET /api/admin/me` | Admin | Data admin login |
| `GET /api/admin/statistik?hari=7\|30\|90` | Admin | Statistik log |
| `GET/POST /api/admin/kategori` | Admin | Daftar / tambah kategori |
| `PATCH /api/admin/kategori/[id]` | Admin | Ubah data lengkap, atau `{ status }` saja |
| `POST /api/admin/kategori/urutan` | Admin | Simpan urutan hasil seret-lepas: `{ ids }` → urutan 1, 2, 3, … |
| `GET/POST /api/admin/pertanyaan` | Admin | Daftar / tambah pertanyaan |
| `PATCH /api/admin/pertanyaan/[id]` | Admin | Ubah / ubah status |
| `POST /api/admin/pertanyaan/urutan` | Admin | Simpan urutan pertanyaan dalam satu kategori (`{ ids }`) |
| `GET/POST /api/admin/pengetahuan` | Admin | Daftar / tambah pengetahuan |
| `PATCH /api/admin/pengetahuan/[id]` | Admin | Ubah / ubah status |
| `POST /api/admin/pengetahuan/urutan` | Admin | Simpan urutan bahan (`{ ids }`) |
| `GET /api/admin/masukan` | Admin | Daftar masukan (terbaru di atas) |
| `GET /api/admin/masukan/baru` | Admin | Jumlah masukan berstatus BARU (badge menu) |
| `PATCH /api/admin/masukan/[id]` | Admin | Ubah status `{ status: BARU / DIBACA / ARSIP }` |
| `GET /api/admin/insight?jenis=statistik&hari=7|30|90` / `?jenis=masukan` | Admin | Rangkuman AI terakhir + `perluDiperbarui` (tanpa memanggil AI) |
| `POST /api/admin/insight` | Admin, 20/jam/IP | Buat rangkuman `{ jenis, hari, paksa }`; `paksa` maks. 1×/5 menit, tanpa `paksa` hanya bila > 6 jam & ada data baru |

## Services

| File | Fungsi |
| --- | --- |
| `content.service.ts` | Konten aktif (batchGet + cache 60 dtk), menu publik, teks bahan AI |
| `chat.service.ts` | Jawab FAQ, pertanyaan bebas (fuzzy FAQ → cache → Gemini), system prompt |
| `small-talk.service.ts` | Deteksi sapaan/terima kasih/"oke" + balasan siap pakai tanpa AI (K-15) |
| `faq-matcher.service.ts` | Pencocokan fuzzy pertanyaan ketikan ↔ FAQ (stemming, sinonim, salah ketik, bobot IDF) |
| `gemini.service.ts` | Panggilan Gemini REST + fallback & cooldown model |
| `log.service.ts` | Simpan log chat + `logRef` bertanda tangan, simpan feedback |
| `stats.service.ts` | Hitung statistik dari log |
| `masukan.service.ts` | Simpan masukan peserta, daftar & ubah status (K-23) |
| `insight.service.ts` | Insight AI: kumpulkan data (pertanyaan bebas per periode / masukan), prompt + skema JSON, validasi & pembersihan hasil, simpan (K-27) |
| `admin-content.service.ts` | CRUD kategori/pertanyaan/pengetahuan (+ hapus cache) |
| `auth.service.ts` | Login admin (bcrypt) |

## Repositories

| File | Sheet |
| --- | --- |
| `sheet-table.ts` | — `createTable()` generik (findAll/findWhere/create/createMany/update/updateMany/parse) |
| `kategori.repository.ts` | `kategori` |
| `pertanyaan.repository.ts` | `pertanyaan` |
| `pengetahuan.repository.ts` | `pengetahuan` |
| `log-chat.repository.ts` | `log_chat` (tanpa `createTable`, ID acak) |
| `admin.repository.ts` | `admin` |

## Shared

| File | Isi |
| --- | --- |
| `shared/utils/app-info.ts` | Nama bot, nama direktorat, nomor WA, `whatsappLink()` |
| `shared/utils/status.ts` | Status konten/admin/log + label |
| `shared/utils/icons.ts` | Pilihan ikon kategori |
| `shared/utils/limits.ts` | Batas panjang input |
| `shared/types/chat.ts` | Tipe menu, riwayat, jawaban |
