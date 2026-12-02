# 05 — Panduan UI (Style Guide)

Pedoman agar halaman baru konsisten. Ada dua gaya:

- **Halaman chat (`/`)** — santai dan ramah (lihat bagian *Halaman Chat* di bawah).
- **Panel admin (`/admin/**`)** — tata letak formal ala CMSP (bagian lain dokumen ini), tetapi **warna & dekorasi
  mengikuti palet gradien halaman chat** (lihat *Panel Admin: Penyesuaian Warna*).

## Halaman Chat

Palet **#cb5eee → #4be1ec di atas putih** (referensi ikon Lordicon *wired-gradient*), dominan putih, tanpa warna flat.
Pengguna bisa mengganti kedua warna (K-12); semua kelas di bawah otomatis ikut karena memakai variabel CSS.
Token di `@theme` (`main.css`): `brand-a` (#cb5eee), `brand-b` (#4be1ec), serta `brand-a-ink` / `brand-b-ink`
(versi lebih tua, **wajib untuk teks** — #4be1ec terlalu terang untuk teks di atas putih maupun teks putih di atasnya).
Warna *ink* dihitung `inkColor()` (`app/utils/brand-colors.ts`): hanya kecerahan OKLCH yang diturunkan sampai kontras
≥ 4,5:1, rona & kepekatan dipertahankan (bawaan: #b244d4 / #05848c). Bila warna bawaan diubah, nilai di `main.css` ikut disesuaikan.

| Kelas | Fungsi |
| --- | --- |
| `gb` | Garis tepi gradien 1,5 px (brand-a 80% → brand-b 85%), isi putih. Variabel: `--gb-from`, `--gb-to`, `--gb-fill`, `--gb-angle` |
| `gb-strong` | Garis gradien penuh warna |
| `gb-soft` | Isi gradien pastel (kotak ikon) |
| `bubble-user` | Bubble peserta: isi pastel + garis penuh, teks gelap |
| `bg-brand` | Isi gradien penuh (hanya untuk ikon putih besar, mis. tombol kirim) |
| `text-brand` | Teks bergradien (pakai warna *ink*) |
| `icon-brand` | Ikon `UIcon` bergradien |
| `gb-spin` | Gradien berputar terus (6 dtk) — kotak chat, avatar header, tombol kirim |
| `gb-spin-hover` | Gradien berputar saat hover — card, tombol aksi, kolom ketik |
| `text-shimmer` | Kilau gradien bergeser — judul DigiBot |
| `float-soft` | Melayang pelan — avatar header |

Logo robot: `components/chat/BotLogo.vue` (SVG outline bergradien). Mata berkedip (`blink`), dan saat induk
`group` di-hover kepala miring + antena memantul + mata berkedip cepat.

Animasi mikro saat hover (token `--animate-*` di `@theme`, dipakai sebagai `group-hover:animate-*`):

| Elemen | Animasi |
| --- | --- |
| Tombol reset ↻ | `animate-spin-once` (berputar satu kali) |
| Tombol kirim | `animate-fly` (pesawat terbang keluar lalu masuk) + membesar |
| Avatar / nama DigiBot | Kepala robot miring, antena memantul, kedip; kilau nama lebih cepat + huruf merenggang |
| Card kategori | Naik 2 px + ikon `animate-wiggle` |
| Card pertanyaan | Geser kanan 4 px + ikon `animate-hop-up` |
| Tombol aksi | "Ya, sesuai" `animate-pop`, "Bukan, tanya AI" `animate-twinkle`, "Kategori Lain" `animate-quarter` |
| 👍 / 👎 | `animate-hop-up` / `animate-hop-down` |
| Tombol WhatsApp | `animate-ring` (bergetar) |
| Pesan baru | `animate-msg-in` (fade + naik) |
| Titik online | Denyut (`animate-ping`) |

Semua animasi dimatikan bila pengguna memilih *prefers-reduced-motion*.
Jangan menambahkan kelas `bg-*` pada elemen `gb` (menimpa gradien garis).

| Elemen | Gaya |
| --- | --- |
| Latar halaman | Kelas `page-bg` (chat, login, admin): putih, rona tema di sudut kiri atas & kanan bawah + pita tipis di bawah; dua blur tipis |
| Kotak chat | `gb gb-strong gb-spin border-2`, `max-w-3xl`, layar ≥ lg: `lg:w-3/4` (75% lebar layar); gelembung bot & card pertanyaan maks. `min(85%,42rem)`, gelembung peserta `min(75%,36rem)`; ponsel: jarak 8 px (`p-2`) + `rounded-2xl`, layar ≥ sm: `sm:py-6` + `sm:rounded-3xl` |
| Kolom ketik (ponsel) | Huruf 16 px (`text-base sm:text-sm`) agar iPhone tidak zoom otomatis |
| Kerapatan ponsel (K-24) | Di bawah `sm` hanya **jarak** yang dirapatkan, ukuran teks tetap (bubble 14 px): avatar header 40 px (`size-10 sm:size-12`), judul `text-lg sm:text-xl`, padding header/area chat/footer & bubble lebih kecil, jarak antarpesan `space-y-4 sm:space-y-5`, catatan bawah versi pendek |
| Tinggi halaman | Halaman chat dikunci satu layar (`h-dvh`, `<html>`/`<body>` `overflow-hidden`); hanya area pesan yang di-scroll |
| Header | Putih; judul `text-brand text-shimmer`; avatar `gb-strong gb-spin float-soft`; garis bawah gradien tipis. Tagline memakai `ChatMarqueeText`: berjalan (jeda di awal, berhenti saat disentuh) hanya bila tidak muat; "kurangi gerakan" → teks terlipat |
| Area pesan | Hampir putih (brand 4–5% di sudut) |
| Bubble bot | `gb`, `rounded-2xl rounded-tl-md` |
| Bubble peserta | `gb bubble-user`, teks `slate-800`, `rounded-2xl rounded-br-md` |
| Card kategori | Ringkas: ikon + nama saja (deskripsi hanya di tooltip), grid 2 / 3 (`sm`) / 4 (`md`) kolom |
| Card kategori/pertanyaan | `gb` + ikon `icon-brand`; hover garis pekat + berputar |
| Pemilih warna tema | `ChatThemePicker`: tombol bulat pojok kanan bawah (≥ sm) / ikon palet di header (ponsel). Isi: 8 paduan siap pakai (pertama = **Default**; tiap paduan dua rona yang kontras, jarak rona ±90–150°, bukan senada) + grid palet 18 rona × 5 kecerahan untuk Warna 1 & Warna 2. Tidak ada tombol "Bawaan" — kembali ke bawaan = pilih paduan Default |
| Tombol aksi | Pil `gb gb-strong gb-spin-hover` + `text-brand`; hover isi pastel. "Ya, sesuai" emerald → brand-b |
| Kolom ketik | Dibungkus `gb` (`UTextarea variant="none"`); fokus → garis pekat |
| Tombol kirim | `bg-brand gb-spin`, ikon putih, membesar sedikit saat hover |
| Tombol WhatsApp | Gradien emerald → teal (tetap hijau agar mudah dikenali) |

- Emoji boleh dipakai secukupnya di teks bot (👋 😊 🙏 ✍️).
- Hanya pesan **terakhir** yang card/tombolnya bisa diklik; pesan lama tampil redup.
- Teks bot dirender lewat `formatMessage()` (tebal, daftar, tautan) — kelas `.chat-content` di `main.css`.

## Panel Admin: Penyesuaian Warna

Tata letak, tabel, form, dan modal tetap mengikuti aturan CMSP di bawah, **tetapi warna biru diganti palet tema**
(ikut warna pilihan pengguna di perangkat itu):

| Elemen | Gaya |
| --- | --- |
| Warna `primary` Nuxt UI | `--ui-primary` = `brand-a-ink` (fokus, badge primary, tautan) |
| Tombol utama (`UButton` solid primary) | Isi `bg-brand-ink` (gradien versi gelap, aman untuk teks putih) — diatur di `app.config.ts` |
| Latar halaman | Putih, warna tema tipis di sudut |
| Sidebar | Putih, garis kanan gradien; logo `ChatBotAvatar`; menu aktif `gb gb-strong gb-soft`; ikon menu beranimasi saat hover |
| Judul halaman (h1) | `text-brand text-shimmer` (menggantikan `text-blue-500`); eyebrow `text-brand-a-ink` |
| Kartu (`UCard`) | `gb shadow-sm shadow-brand-a/5 ring-0` (menggantikan `ring-1 ring-slate-200/70`) |
| Judul kolom tabel | `text-brand-a-ink` (menggantikan `text-blue-600`) |
| Kotak filter / info | `gb gb-soft` (menggantikan `border-blue-100 bg-blue-50/50`) |
| Kotak ikon | `gb gb-soft` + `icon-brand` |
| Grafik & bar | Gradien `from-brand-a to-brand-b` |
| Halaman login | Kartu `gb gb-strong gb-spin`, logo robot, input bergaris gradien |

Warna **status** (badge hijau/kuning/merah, nada amber/red/sky di modal aksi) **tidak** diubah karena bermakna.
Bila aturan CMSP di bawah menyebut kelas biru, gunakan padanan pada tabel di atas.

---

Bagian berikut berlaku untuk **panel admin**. Disarikan dari proyek CMSP.

## Prinsip

- **Bersih dan formal** — aplikasi instansi pemerintah: putih, biru, abu-abu (slate).
- **Bahasa Indonesia baku**, sapaan "Anda". Hindari istilah teknis di UI
  (tulis "Pengajuan", bukan "Application").
- **Light mode saja** (`colorMode.preference = 'light'`).
- Utamakan **komponen Nuxt UI** (`UButton`, `UCard`, `UBadge`, `UModal`, `UInput`, `USelect`,
  `UTextarea`, `UAvatar`, `UIcon`, `toast`). Jangan membuat tombol/kartu dari nol.
- Hanya **Tailwind utility class**; tidak menulis CSS kustom kecuali terpaksa.

## Warna

Tema di `app/app.config.ts`: `primary = blue`, `neutral = slate`.

| Kegunaan | Class |
| --- | --- |
| Latar halaman dashboard | `bg-gradient-to-br from-blue-50 via-white to-indigo-50` (sudah di layout) |
| Aksen / eyebrow / ikon utama | `text-primary`, latar ikon `bg-blue-50` |
| Judul halaman (h1) — tingkat 1 | `text-blue-500` |
| Judul section/kartu (h2/h3) — tingkat 2 | `text-slate-900` |
| Teks isi, sub judul & keterangan — tingkat 3 | `text-slate-600` |
| Teks redup (keterangan kecil, ikon pendukung) | `text-slate-500` |

**Hierarki warna teks:** judul halaman **biru** → judul section/kartu **hitam** → sub judul,
deskripsi, dan label **abu-abu** (`slate-600`). Jangan memakai `text-slate-400` atau
`text-gray-*` untuk teks; gunakan skala `slate` di atas. Pengecualian: hero landing page.
| Border | `border-slate-200` atau `ring-1 ring-slate-200/70` |
| Kotak informasi abu-abu | `rounded-xl border border-slate-200 bg-slate-50 p-4` |
| Kotak info biru | `rounded-xl border border-blue-100 bg-blue-50/70 p-4` |

Gunakan `slate-*`, **bukan** `gray-*` (beberapa file lama masih memakai `gray`; seragamkan saat disentuh).

### Warna status (`UBadge color=...`, `variant="subtle"`)

| Arti | `color` | Contoh status |
| --- | --- | --- |
| Berhasil / aktif / diterima | `success` | `ACTIVE`, diterima, tahap `OPEN` |
| Menunggu / perlu tindakan | `warning` | menunggu verifikasi, "Perlu Perbaikan" |
| Gagal / ditutup / ditolak | `error` | ditolak, `CLOSED`, `DISABLED` |
| Informasi / selesai | `primary` atau `info` | `COMPLETED`, label role |
| Netral / draf | `neutral` | `DRAFT` |
| Selesai dikerjakan (ungu) | `secondary` (= `violet`, di `app.config.ts`) | pekerjaan "Selesai" |

Jika halaman punya **card ringkasan** per status, warna badge di tabel **harus sama** dengan warna card
terkait (abu = `neutral`, kuning = `warning`, ungu = `secondary`, hijau = `success`, merah = `error`,
biru = `info`/`primary`).

**Warna solid, bukan transparan.** Latar & garis tepi `UBadge` dan `UAlert` (varian `subtle`, `soft`,
`outline`) sudah dibuat **solid** di `app/app.config.ts` (campuran warna tema dengan putih), agar tidak
tercampur dengan latar halaman yang bergradasi. Untuk elemen buatan sendiri di atas latar berwarna,
pakai warna solid (mis. `bg-amber-50`, `border-amber-200`), **jangan** opacity seperti `bg-warning/10`
atau `bg-primary/5`.

**Latar muda selalu bergaris tepi.** Elemen berlatar hampir putih (`bg-{warna}-50/100`, mis. kotak ikon,
kotak ringkasan, kotak info, tab tidak aktif) wajib diberi `border` senada: abu-abu → `border-slate-400`,
warna lain → `border-{warna}-300` (mis. `border border-blue-300 bg-blue-50`). Garis tepi kartu/tabel umum tetap `slate-300`.

**Form dalam mode tinjau** (dibuka petugas untuk memeriksa) bukan form isian:
tanda wajib (`*`), petunjuk format/ukuran file, dan tombol tambah/hapus tidak ditampilkan.

Selalu tampilkan **label Bahasa Indonesia**, bukan nilai mentah database
(mis. `pending_verification` → "Menunggu Verifikasi"). Label role/status disimpan sebagai map di
`shared/utils/*`, jangan dibuat ulang di tiap halaman.

## Tipografi

| Elemen | Class |
| --- | --- |
| Eyebrow (label kecil di atas judul) | `text-sm font-medium text-primary` |
| Judul halaman (h1) | `text-2xl font-bold tracking-tight text-blue-500 sm:text-3xl` |
| Deskripsi halaman | `mt-2 max-w-2xl text-sm leading-6 text-slate-600` |
| Judul kartu/section (h2) | `font-semibold text-slate-900` (atau `text-lg font-semibold`) |
| Deskripsi kartu | `mt-1 text-sm text-slate-600` |
| Label field | `text-sm text-slate-600` |
| Nilai field | `text-sm font-semibold text-slate-800` |

## Kerangka Halaman Dashboard

Layout `admin` (sidebar + header ponsel) sudah disediakan. Halaman cukup mengisi konten, dengan `<AdminPageHeader>` untuk bagian judul:

```vue
<script setup lang="ts">
definePageMeta({ layout: 'admin' })
useHead({ title: 'Judul Halaman' })
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-6">
    <!-- Header halaman -->
    <section class="flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <p class="text-sm font-medium text-primary">Nama Modul</p>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-blue-500 sm:text-3xl">
          Judul Halaman
        </h1>
        <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Penjelasan singkat fungsi halaman.
        </p>
      </div>

      <div class="flex shrink-0 items-center gap-3">
        <UButton color="neutral" variant="outline" icon="i-lucide-arrow-left" to="/admin/halaman-sebelumnya">
          Kembali
        </UButton>
        <UButton icon="i-lucide-plus">Aksi Utama</UButton>
      </div>
    </section>

    <!-- Konten -->
    <UCard class="ring-1 ring-slate-200/70 shadow-sm">
      ...
    </UCard>
  </div>
</template>
```

- Lebar konten: `max-w-6xl` (umum), `max-w-7xl` (dashboard/tabel lebar), `max-w-3xl`–`max-w-5xl` (form).
- Jarak antar section: `space-y-6` (atau `space-y-8` untuk dashboard).
- Grid kartu: `grid gap-5 sm:grid-cols-2` / `lg:grid-cols-3`.

## Pola Komponen

### Kartu dengan ikon judul

```vue
<UCard class="ring-1 ring-slate-200/70 shadow-sm">
  <template #header>
    <div class="flex items-start gap-3">
      <div class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50">
        <UIcon name="i-lucide-file-text" class="size-5 text-primary" />
      </div>
      <div>
        <h2 class="font-semibold text-slate-900">Judul Kartu</h2>
        <p class="mt-1 text-sm text-slate-600">Keterangan singkat.</p>
      </div>
    </div>
  </template>
  ...
</UCard>
```

### Daftar detail (label–nilai)

```vue
<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
  <div v-for="item in details" :key="item.label"
       class="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
    <p class="text-sm text-slate-600">{{ item.label }}</p>
    <p class="mt-2 break-words text-sm font-semibold text-slate-800">
      {{ item.value || 'Belum diisi' }}
    </p>
  </div>
</div>
```

### Tombol Kembali (wajib seragam)

Selalu di **kanan atas** halaman (sejajar judul), bentuk outline dengan panah dan teks **"Kembali"** saja:

```vue
<UButton to="/halaman-sebelumnya" color="neutral" variant="outline" icon="i-lucide-arrow-left">
  Kembali
</UButton>
```

Jangan memakai variasi lain (ghost, teks panjang seperti "Kembali ke Daftar ...", atau posisi kiri).
Jangan membuat baris tersendiri untuk tombol Kembali di atas judul (boros ruang).

Jika halaman punya badge status, letakkan **di bawah** tombol Kembali:

```vue
<div class="flex items-start justify-between gap-4">
  <div class="min-w-0">
    <h1 class="text-xl font-semibold text-slate-900 sm:text-2xl">Judul</h1>
    <p class="mt-1 text-sm text-slate-600">Keterangan singkat</p>
  </div>
  <div class="flex shrink-0 flex-col items-end gap-2">
    <UButton to="/..." color="neutral" variant="outline" icon="i-lucide-arrow-left" size="sm">Kembali</UButton>
    <UBadge color="success" variant="subtle">Aktif</UBadge>
  </div>
</div>
```

### Tombol

| Jenis | Props |
| --- | --- |
| Aksi utama | default (`color="primary"`, solid) |
| Sekunder / Kembali / Batal | `color="neutral" variant="outline"` |
| Aksi positif (aktifkan, terima) | `color="success"` |
| Aksi berbahaya (tolak, nonaktifkan, tutup) | `color="error"` — **wajib konfirmasi modal** |
| Ikon saja | `variant="ghost" square` + `aria-label` |

Saat proses berjalan: `:loading="isSubmitting" :disabled="isSubmitting"`.

### Tabel daftar (wajib seragam)

- **Judul kolom selalu satu baris** (`th { white-space: nowrap }` di `main.css`). Pada tabel
  `table-fixed`, beri lebar kolom yang cukup untuk judulnya (mis. `w-40`, `w-44`) dan naikkan
  `min-w-[...]` tabel; kelebihan lebar ditangani scroller.

- Kartu `UCard`. Header kartu: judul + deskripsi di kiri, **Muat Ulang** (`neutral outline`, `size="sm"`,
  ikon `i-lucide-refresh-cw`) di kanan; di bawahnya kotak filter `border-blue-100 bg-blue-50/50`
  (pencarian + `USelect` status).
- Header kolom: `px-4 py-3 font-semibold text-blue-600`. Kolom teks **rata kiri**;
  kolom **Status** dan **Aksi** **rata tengah**.
- **Setiap tabel wajib berpaginasi**: `useTablePagination(filteredItems)` + `<TablePagination>` di footer kartu
  (pilihan 5/10/20/50 per halaman, default 10); panggil `reset` saat filter/pencarian berubah.
- Garis tipis pemisah antarkolom berlaku otomatis untuk semua `<table>` (aturan global di
  `app/assets/css/main.css`); tidak perlu kelas tambahan.
- Tabel ringkas (mis. daftar master, manajemen akun): teks panjang satu baris dengan `truncate`
  (+ `table-fixed` dan `:title` berisi teks lengkap), badge status tanpa `min-w`, dan tombol aksi
  ikon saja (`square size="md"`, `aria-label` + `title`).
- Sel: `px-4 py-4`. Badge status `inline-flex min-w-32 justify-center`.
- Tombol aksi di kolom Aksi: **berlabel + ikon**, `size="sm"`, `class="inline-flex w-32 justify-center"`
  Aturan ikon **seragam di semua tabel proses**:
  - Ada pekerjaan (memverifikasi, menilai, mengubah): `color="primary"` solid + ikon **`i-lucide-pencil`**,
    label kerja (**Verifikasi**, **Nilai**).
  - Hanya melihat: `color="neutral" variant="outline"` + ikon **`i-lucide-eye`**, label **Lihat**.
  - Tombol "kerja" hanya bila benar-benar bisa dikerjakan (tahap dibuka, tidak menunggu tahap sebelumnya);
    selain itu tampil sebagai **Lihat**.
  - Belum bisa diproses sama sekali: tombol outline `disabled` dengan keterangan singkat.
- **Lebih dari satu aksi per baris** (mis. manajemen akun): satu tombol ikon
  `i-lucide-settings-2` (`color="primary"` solid, `square size="md"`) yang membuka **`<TableActionModal>`**
  berisi ringkasan baris + daftar pilihan (ikon berwarna, judul, keterangan; aksi yang belum tersedia
  tampil nonaktif dengan alasannya). Jangan menaruh beberapa tombol di dalam sel.
- **Konten yang semua aksinya ada di form** (kategori, pertanyaan, pengetahuan; K-17): tombol ikon `i-lucide-pencil` langsung membuka modal
  ubah. Status diatur dengan switch di form; tombol **Hapus** (`color="error" variant="ghost"`) di kiri bawah footer
  modal, lalu konfirmasi `AdminConfirmDeleteModal`.
- **Urutan tampil** diatur dengan seret-lepas baris (`useRowReorder`, ikon `i-lucide-grip-vertical` di kolom pertama),
  bukan kolom/isian angka. Pegangan memakai `<AdminDragHandle>`. Seret dimatikan saat pencarian aktif; untuk
  pertanyaan hanya aktif bila satu kategori dipilih (urutan berlaku per kategori).
- **Pilihan ikon kategori**: grid semua ikon (`CATEGORY_ICONS`, 7 per baris), bukan dropdown; ikon terpilih
  `gb gb-strong gb-soft`, namanya tampil di samping label.
- **Isi sel nilai/status cukup badge** (`UBadge variant="subtle"`), seragam dalam satu tabel — jangan
  mencampur teks berwarna dan badge. Penjelasan tambahan (alasan, rincian) ditaruh di modal/halaman detail.
- Status "menunggu tahap sebelumnya" memakai warna
  **`warning`** (kuning), baik badge maupun kotak info di halaman detail.
- Footer: jumlah data yang ditampilkan (dan paginasi bila ada).

### Ikon

Lucide via `i-lucide-*`. Yang lazim dipakai: `calendar-days` (periode), `users` (akun),
`chart-column` (statistik), `clipboard-check` (pemeriksaan), `file-text` (dokumen), `settings-2` (pilihan aksi),
`user-round` (profil), `key-round` (kata sandi), `log-out`, `arrow-left` (kembali),
`plus` (tambah), `refresh-cw` (muat ulang), `circle-check`, `circle-alert`, `circle-x`,
`info`, `loader-circle` (loading, dengan `animate-spin`), `lock`, `lock-open`.

### Modal konfirmasi

Gunakan `UModal` dengan `v-model:open`. Struktur: header (ikon berwarna + judul + subjudul),
isi (ringkasan objek yang diubah dalam kotak abu-abu), footer (Batal `neutral outline` +
tombol aksi sesuai warna). Saat memproses, set `:dismissible="false"`.

### Notifikasi (toast)

```ts
const toast = useToast()

toast.add({ title: 'Berhasil disimpan', description: '...', color: 'success', icon: 'i-lucide-circle-check' })
toast.add({ title: 'Gagal menyimpan', description: message, color: 'error', icon: 'i-lucide-circle-x' })
toast.add({ title: 'Data belum lengkap', description: '...', color: 'warning', icon: 'i-lucide-circle-alert' })
```

Pesan error dari server ada di `error.data.statusMessage`:

```ts
catch (error: unknown) {
  const data = (error as { data?: { statusMessage?: string } }).data
  toast.add({ title: 'Gagal', description: data?.statusMessage || 'Terjadi kesalahan. Silakan coba lagi.', color: 'error' })
}
```

### State halaman

Setiap halaman yang memuat data wajib punya tiga state:

1. **Loading** — `UIcon i-lucide-loader-circle animate-spin` + teks "Memuat ...".
2. **Error** — kartu berisi ikon `circle-alert` merah, pesan, dan tombol "Muat Ulang".
3. **Kosong** — ikon besar abu-abu di tengah, judul ("Belum Ada ..."), keterangan, tombol aksi bila relevan.

## Teks Informasi

- Teks pengumuman/status untuk pengguna **singkat**: judul + 1–2 kalimat pendek.
- Catat daftar kondisi dan teks final dalam tabel di dokumen ini (Kondisi / Status / Warna-ikon / Judul / Teks)
  agar mudah ditinjau dan diubah.

## Format Data

| Data | Format | Cara |
| --- | --- | --- |
| Tanggal & waktu | `13 Nov 2026, 09.30` | `new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })` |
| Tanggal saja | `13 November 2026` | `Intl.DateTimeFormat('id-ID', { dateStyle: 'long' })` |
| Ukuran file | `1,2 MB` | — |
| Nilai kosong | `Belum diisi` / `-` | — |

Data waktu dari server berformat ISO UTC; tampilkan dalam zona waktu browser.

## Form

- Label di atas field, `text-sm font-medium text-slate-700`; tandai wajib dengan `*`.
- Field lebar penuh: `class="w-full"`; ukuran `size="lg"` atau `size="xl"` untuk form utama.
- Validasi di client untuk kenyamanan, **tetap** divalidasi ulang di server.
- Pesan error per field di bawah field, `text-sm text-red-600`.
- Tombol form di kanan bawah: Batal (outline) lalu Simpan (primary).

## Aksesibilitas

- Tombol ikon wajib `aria-label`.
- Jangan menyampaikan status hanya lewat warna — selalu ada teks label.
- Elemen yang bisa diklik pakai `<button>`/`<NuxtLink>`/`UButton`, bukan `<div @click>`.

## Responsif

Dashboard dirancang desktop-first (sidebar tetap `w-72`). Konten halaman tetap harus
rapi di layar kecil: gunakan `flex-wrap`, `sm:grid-cols-2`, `min-w-0` + `truncate`/`break-words`
untuk teks panjang (email, nama instansi).
