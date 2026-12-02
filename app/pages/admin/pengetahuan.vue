<script setup lang="ts">
import { CONTENT_STATUS } from '#shared/utils/status'
import { LIMITS } from '#shared/utils/limits'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Pengetahuan AI' })

type Row = {
  pengetahuan_id: string
  judul: string
  isi: string
  urutan: string
  status: string
}

const { items, pending, error, reload, setStatus, save } = useAdminList<Row>('/api/admin/pengetahuan', 'Pengetahuan')

const search = ref('')
const filtered = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return keyword
    ? items.value.filter((item) => item.judul.toLowerCase().includes(keyword) || item.isi.toLowerCase().includes(keyword))
    : items.value
})
const pagination = useTablePagination(filtered)
watch(search, () => pagination.reset())

// Urutan bahan = urutan dibaca AI; diatur dengan seret-lepas (K-17).
const canReorder = computed(() => !search.value.trim() && items.value.length > 1)
const reorder = useRowReorder({ items, list: () => filtered.value, getId: (row) => row.pengetahuan_id, url: '/api/admin/pengetahuan/urutan', reload })

/*
 * Perkiraan isi yang dibaca AI per pertanyaan bebas: bahan aktif + pertanyaan siap pakai aktif
 * (di kategori aktif), sama seperti `buildKnowledgeText()` di server. Kasar: ±4 karakter per token.
 */
type Faq = { kategori_id: string, pertanyaan: string, jawaban: string, status: string }
type Kategori = { kategori_id: string, status: string }
const { items: faqList, reload: reloadFaq } = useAdminList<Faq>('/api/admin/pertanyaan', 'Pertanyaan')
const { items: kategoriList, reload: reloadKategori } = useAdminList<Kategori>('/api/admin/kategori', 'Kategori')

const isActive = (item: { status: string }) => item.status === CONTENT_STATUS.ACTIVE
const knowledgeChars = computed(() => items.value.filter(isActive)
  .reduce((total, item) => total + item.judul.length + item.isi.length, 0))
const faqChars = computed(() => {
  const activeKategori = new Set(kategoriList.value.filter(isActive).map((item) => item.kategori_id))
  return faqList.value.filter((item) => isActive(item) && activeKategori.has(item.kategori_id))
    .reduce((total, item) => total + item.pertanyaan.length + item.jawaban.length, 0)
})
const approxTokens = computed(() => Math.ceil((knowledgeChars.value + faqChars.value) / 4))

function reloadAll() {
  reload()
  reloadFaq()
  reloadKategori()
}

/* ------------------------------ form ------------------------------ */

const formOpen = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const editingRow = ref<Row | null>(null)
const form = reactive({ judul: '', isi: '', aktif: true })

function openForm(row?: Row) {
  editingId.value = row?.pengetahuan_id ?? null
  editingRow.value = row ?? null
  form.judul = row?.judul ?? ''
  form.isi = row?.isi ?? ''
  form.aktif = row ? row.status === CONTENT_STATUS.ACTIVE : true
  formOpen.value = true
}

async function submitForm() {
  saving.value = true
  const ok = await save(editingId.value, {
    judul: form.judul,
    isi: form.isi,
    status: form.aktif ? CONTENT_STATUS.ACTIVE : CONTENT_STATUS.INACTIVE,
  })
  saving.value = false
  if (ok) formOpen.value = false
}

/* ------------------------------ hapus ----------------------------- */

const deleteOpen = ref(false)
const deleting = ref(false)

async function confirmDelete() {
  if (!editingRow.value) return
  deleting.value = true
  const ok = await setStatus(editingRow.value.pengetahuan_id, CONTENT_STATUS.DELETED)
  deleting.value = false
  if (ok) {
    deleteOpen.value = false
    formOpen.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-6">
    <AdminPageHeader
      eyebrow="Konten Chatbot"
      title="Pengetahuan AI"
      description="Bahan bacaan AI untuk menjawab pertanyaan bebas. AI hanya menjawab dari bahan ini dan daftar pertanyaan siap pakai."
    >
      <UButton icon="i-lucide-plus" @click="openForm()">Tambah</UButton>
    </AdminPageHeader>

    <div class="gb gb-soft rounded-xl p-4 text-sm text-slate-600">
      <div class="flex items-start gap-3">
        <UIcon name="i-lucide-info" class="icon-brand mt-0.5 size-5 shrink-0" />
        <ul class="list-disc space-y-1.5 ps-4">
          <li>
            Satu bahan untuk satu topik, misalnya <em>"Jadwal VPL 2026"</em> atau <em>"Cara Mengunduh Sertifikat"</em>.
            Tulis selengkap mungkin, karena AI hanya menjawab dari yang tertulis.
          </li>
          <li>
            Setiap ada pertanyaan bebas, AI membaca semua bahan aktif dan semua pertanyaan siap pakai.
            Saat ini ± <strong class="text-slate-800">{{ formatNumber(approxTokens) }} token</strong> per pertanyaan.
            Tidak ada batas, tetapi makin banyak isinya, makin cepat kuota AI terpakai.
          </li>
        </ul>
      </div>
    </div>

    <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
      <template #header>
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="font-semibold text-slate-900">Daftar Bahan</h2>
            <p class="mt-1 text-sm text-slate-600">
              Bahan nonaktif tidak dibaca AI. Seret baris lewat ikon <UIcon name="i-lucide-grip-vertical" class="inline-block size-4 align-text-bottom" /> untuk mengatur urutan.
            </p>
          </div>
          <UButton color="neutral" variant="outline" size="sm" icon="i-lucide-refresh-cw" @click="reloadAll">Muat Ulang</UButton>
        </div>
        <div class="mt-4 rounded-xl gb gb-soft p-3">
          <UInput v-model="search" icon="i-lucide-search" placeholder="Cari judul atau isi ..." class="w-full sm:w-80" />
        </div>
      </template>

      <AdminLoadState
        :pending="pending"
        :error="error"
        :empty="filtered.length === 0"
        :empty-title="items.length ? 'Tidak Ada yang Cocok' : 'Belum Ada Bahan'"
        empty-description="Tambahkan bahan pengetahuan agar AI dapat menjawab pertanyaan bebas."
        empty-icon="i-lucide-book-open"
        @retry="reloadAll"
      >
        <div class="overflow-x-auto">
          <table class="w-full min-w-[820px] table-fixed text-left text-sm">
            <thead class="border-b border-slate-200 bg-slate-50">
              <tr>
                <th class="w-12 px-2 py-3" aria-label="Seret" />
                <th class="w-14 px-4 py-3 font-semibold text-brand-a-ink">No.</th>
                <th class="px-4 py-3 font-semibold text-brand-a-ink">Judul &amp; Isi</th>
                <th class="w-32 px-4 py-3 text-center font-semibold text-brand-a-ink">Panjang</th>
                <th class="w-28 px-4 py-3 text-center font-semibold text-brand-a-ink">Status</th>
                <th class="w-20 px-4 py-3 text-center font-semibold text-brand-a-ink">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              <tr
                v-for="(row, index) in pagination.items.value"
                :key="row.pengetahuan_id"
                v-bind="reorder.rowAttrs(pagination.offset.value + index, canReorder)"
                class="transition-colors"
                :class="reorder.rowClass(pagination.offset.value + index)"
              >
                <td class="px-2 py-3 text-center">
                  <AdminDragHandle :enabled="canReorder" disabled-hint="Kosongkan pencarian untuk mengubah urutan" />
                </td>
                <td class="px-4 py-3 text-slate-600">{{ pagination.offset.value + index + 1 }}</td>
                <td class="px-4 py-3">
                  <p class="truncate font-semibold text-slate-900" :title="row.judul">{{ row.judul }}</p>
                  <p class="truncate text-xs text-slate-600">{{ plainText(row.isi) }}</p>
                </td>
                <td class="px-4 py-3 text-center text-slate-700">{{ formatNumber(row.isi.length) }}</td>
                <td class="px-4 py-3 text-center"><AdminStatusBadge :status="row.status" /></td>
                <td class="px-4 py-3 text-center">
                  <UButton square size="md" icon="i-lucide-pencil" aria-label="Ubah" title="Ubah" @click="openForm(row)" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </AdminLoadState>

      <template v-if="!pending && !error && filtered.length" #footer>
        <TablePagination v-model:page="pagination.page.value" v-model:page-size="pagination.pageSize.value" :total="filtered.length" label="bahan" />
      </template>
    </UCard>

    <!-- Form -->
    <UModal v-model:open="formOpen" :dismissible="!saving" :title="editingId ? 'Ubah Bahan Pengetahuan' : 'Tambah Bahan Pengetahuan'" :ui="{ content: 'sm:max-w-3xl' }">
      <template #body>
        <form id="pengetahuan-form" class="space-y-4" @submit.prevent="submitForm">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Judul / Topik *</label>
            <UInput v-model="form.judul" :maxlength="LIMITS.pengetahuanJudul" placeholder="Contoh: Ketentuan Sertifikat VPL" class="w-full" />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Isi *</label>
            <UTextarea
              v-model="form.isi"
              :rows="14"
              :maxlength="LIMITS.pengetahuanIsi"
              placeholder="Tulis informasi dalam paragraf atau daftar. Contoh:&#10;- Sertifikat terbit paling lambat 14 hari setelah kegiatan.&#10;- Syarat: kehadiran minimal 80%."
              class="w-full"
            />
            <p class="mt-1 text-right text-xs text-slate-500">{{ formatNumber(form.isi.length) }}/{{ formatNumber(LIMITS.pengetahuanIsi) }}</p>
          </div>
          <USwitch v-model="form.aktif" label="Dibaca AI" />
        </form>
      </template>
      <template #footer>
        <div class="flex w-full items-center gap-2">
          <UButton
            v-if="editingId"
            color="error"
            variant="ghost"
            icon="i-lucide-trash-2"
            :disabled="saving"
            @click="deleteOpen = true"
          >
            Hapus
          </UButton>
          <UButton class="ms-auto" color="neutral" variant="outline" :disabled="saving" @click="formOpen = false">Batal</UButton>
          <UButton
            type="submit"
            form="pengetahuan-form"
            icon="i-lucide-save"
            :loading="saving"
            :disabled="saving || !form.judul.trim() || !form.isi.trim()"
          >
            Simpan
          </UButton>
        </div>
      </template>
    </UModal>

    <AdminConfirmDeleteModal
      v-model:open="deleteOpen"
      v-model:processing="deleting"
      title="Hapus bahan pengetahuan?"
      :summary="editingRow?.judul ?? ''"
      @confirm="confirmDelete"
    />
  </div>
</template>
