<script setup lang="ts">
import { CONTENT_STATUS } from '#shared/utils/status'
import { LIMITS } from '#shared/utils/limits'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Pertanyaan' })

type Row = {
  pertanyaan_id: string
  kategori_id: string
  pertanyaan: string
  jawaban: string
  urutan: string
  status: string
}
type Kategori = { kategori_id: string, nama: string }

const { items, pending, error, reload, setStatus, save } = useAdminList<Row>('/api/admin/pertanyaan', 'Pertanyaan')
const { items: kategoriList, reload: reloadKategori } = useAdminList<Kategori>('/api/admin/kategori', 'Kategori')

const kategoriName = computed(() => new Map(kategoriList.value.map((item) => [item.kategori_id, item.nama])))
const kategoriOptions = computed(() => kategoriList.value.map((item) => ({ label: item.nama, value: item.kategori_id })))

const search = ref('')
const filterKategori = ref('ALL')
const filterKategoriItems = computed(() => [{ label: 'Semua kategori', value: 'ALL' }, ...kategoriOptions.value])

/** Posisi kategori (sesuai urutan di menu Kategori); kategori yang sudah dihapus di paling akhir. */
const kategoriPosition = computed(() => new Map(kategoriList.value.map((item, index) => [item.kategori_id, index])))
const byKategoriThenOrder = (a: Row, b: Row) =>
  (kategoriPosition.value.get(a.kategori_id) ?? Number.MAX_SAFE_INTEGER) - (kategoriPosition.value.get(b.kategori_id) ?? Number.MAX_SAFE_INTEGER)
  || (Number(a.urutan) || 0) - (Number(b.urutan) || 0)

// Dikelompokkan per kategori (urutan kategori, lalu urutan pertanyaan) = sama seperti yang dilihat peserta.
const filtered = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return items.value
    .filter((item) =>
      (filterKategori.value === 'ALL' || item.kategori_id === filterKategori.value)
      && (!keyword || item.pertanyaan.toLowerCase().includes(keyword) || item.jawaban.toLowerCase().includes(keyword)))
    .sort(byKategoriThenOrder)
})

/** Baris yang jawabannya sedang dibuka (pratinjau di bawah baris). */
const expandedId = ref<string | null>(null)
const toggleExpanded = (id: string) => {
  expandedId.value = expandedId.value === id ? null : id
}
const pagination = useTablePagination(filtered)
watch([search, filterKategori], () => pagination.reset())

/* --------------------------- seret-lepas --------------------------- */

// Urutan card pertanyaan berlaku per kategori → seret hanya saat satu kategori dipilih dan tanpa pencarian (K-17).
const canReorder = computed(() => filterKategori.value !== 'ALL' && !search.value.trim() && filtered.value.length > 1)
const reorderHint = computed(() => (filterKategori.value === 'ALL'
  ? 'Pilih satu kategori untuk mengubah urutan'
  : 'Kosongkan pencarian untuk mengubah urutan'))
const reorder = useRowReorder({ items, list: () => filtered.value, getId: (row) => row.pertanyaan_id, url: '/api/admin/pertanyaan/urutan', reload })

function reloadAll() {
  reload()
  reloadKategori()
}

/* ------------------------------ form ------------------------------ */

const formOpen = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const showPreview = ref(false)
const editingRow = ref<Row | null>(null)
const form = reactive({ kategoriId: '', pertanyaan: '', jawaban: '', aktif: true })
const canSubmit = computed(() => Boolean(form.kategoriId && form.pertanyaan.trim() && form.jawaban.trim()))
const previewHtml = computed(() => formatMessage(form.jawaban || 'Belum ada jawaban.'))

function openForm(row?: Row) {
  editingId.value = row?.pertanyaan_id ?? null
  editingRow.value = row ?? null
  form.kategoriId = row?.kategori_id ?? (filterKategori.value !== 'ALL' ? filterKategori.value : kategoriList.value[0]?.kategori_id ?? '')
  form.pertanyaan = row?.pertanyaan ?? ''
  form.jawaban = row?.jawaban ?? ''
  form.aktif = row ? row.status === CONTENT_STATUS.ACTIVE : true
  showPreview.value = false
  formOpen.value = true
}

async function submitForm() {
  saving.value = true
  const ok = await save(editingId.value, {
    kategoriId: form.kategoriId,
    pertanyaan: form.pertanyaan,
    jawaban: form.jawaban,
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
  const ok = await setStatus(editingRow.value.pertanyaan_id, CONTENT_STATUS.DELETED)
  deleting.value = false
  if (ok) {
    deleteOpen.value = false
    formOpen.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6">
    <AdminPageHeader
      eyebrow="Konten Chatbot"
      title="Pertanyaan Siap Pakai"
      description="Pertanyaan tampil sebagai card setelah peserta memilih kategori. Jawabannya juga menjadi bahan bacaan AI."
    >
      <UButton icon="i-lucide-plus" :disabled="kategoriList.length === 0" @click="openForm()">Tambah</UButton>
    </AdminPageHeader>

    <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
      <template #header>
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="font-semibold text-slate-900">Daftar Pertanyaan</h2>
            <p class="mt-1 text-sm text-slate-600">
              Pilih satu kategori lalu seret baris lewat ikon <UIcon name="i-lucide-grip-vertical" class="inline-block size-4 align-text-bottom" /> untuk mengatur urutan card.
            </p>
          </div>
          <UButton color="neutral" variant="outline" size="sm" icon="i-lucide-refresh-cw" @click="reloadAll">Muat Ulang</UButton>
        </div>
        <div class="mt-4 flex flex-wrap gap-3 rounded-xl gb gb-soft p-3">
          <UInput v-model="search" icon="i-lucide-search" placeholder="Cari pertanyaan atau jawaban ..." class="w-full sm:w-80" />
          <USelect v-model="filterKategori" :items="filterKategoriItems" value-key="value" label-key="label" class="w-full sm:w-56" aria-label="Filter kategori" />
        </div>
      </template>

      <AdminLoadState
        :pending="pending"
        :error="error"
        :empty="filtered.length === 0"
        :empty-title="items.length ? 'Tidak Ada yang Cocok' : 'Belum Ada Pertanyaan'"
        :empty-description="kategoriList.length ? 'Tambahkan pertanyaan beserta jawabannya.' : 'Buat kategori terlebih dahulu di menu Kategori.'"
        empty-icon="i-lucide-message-circle-question"
        @retry="reloadAll"
      >
        <div class="overflow-x-auto">
          <table class="w-full min-w-[900px] table-fixed text-left text-sm">
            <thead class="border-b border-slate-200 bg-slate-50">
              <tr>
                <th class="w-12 px-2 py-3" aria-label="Seret" />
                <th class="w-14 px-4 py-3 font-semibold text-brand-a-ink">No.</th>
                <th class="px-4 py-3 font-semibold text-brand-a-ink">Pertanyaan &amp; Jawaban</th>
                <th class="w-44 px-4 py-3 font-semibold text-brand-a-ink">Kategori</th>
                <th class="w-28 px-4 py-3 text-center font-semibold text-brand-a-ink">Status</th>
                <th class="w-20 px-4 py-3 text-center font-semibold text-brand-a-ink">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              <template v-for="(row, index) in pagination.items.value" :key="row.pertanyaan_id">
              <tr
                v-bind="reorder.rowAttrs(pagination.offset.value + index, canReorder)"
                class="transition-colors"
                :class="reorder.rowClass(pagination.offset.value + index)"
              >
                <td class="px-2 py-3 text-center">
                  <AdminDragHandle :enabled="canReorder" :disabled-hint="reorderHint" />
                </td>
                <td class="px-4 py-3 text-slate-600">{{ pagination.offset.value + index + 1 }}</td>
                <td class="px-4 py-3">
                  <!-- Klik untuk membuka/menutup pratinjau jawaban. -->
                  <button
                    type="button"
                    class="group flex w-full min-w-0 items-center gap-2 text-left"
                    :aria-expanded="expandedId === row.pertanyaan_id"
                    :title="expandedId === row.pertanyaan_id ? 'Tutup jawaban' : 'Lihat jawaban'"
                    @click="toggleExpanded(row.pertanyaan_id)"
                  >
                    <span class="min-w-0 flex-1">
                      <span class="block truncate font-semibold text-slate-900 group-hover:text-brand-a-ink">{{ row.pertanyaan }}</span>
                      <span v-if="expandedId !== row.pertanyaan_id" class="block truncate text-xs text-slate-600">{{ plainText(row.jawaban) }}</span>
                    </span>
                    <UIcon
                      name="i-lucide-chevron-down"
                      class="size-4 shrink-0 text-slate-400 transition-transform group-hover:text-slate-700"
                      :class="{ 'rotate-180': expandedId === row.pertanyaan_id }"
                    />
                  </button>
                </td>
                <td class="truncate px-4 py-3 text-slate-700">{{ kategoriName.get(row.kategori_id) ?? '-' }}</td>
                <td class="px-4 py-3 text-center"><AdminStatusBadge :status="row.status" /></td>
                <td class="px-4 py-3 text-center">
                  <UButton square size="md" icon="i-lucide-pencil" aria-label="Ubah" title="Ubah" @click="openForm(row)" />
                </td>
              </tr>
              <!-- Pratinjau jawaban seperti tampil di chatbot. Aman: formatMessage meng-escape seluruh teks. -->
              <tr v-if="expandedId === row.pertanyaan_id" class="bg-slate-50/70">
                <td colspan="2" />
                <td colspan="4" class="px-4 pb-4 pt-1">
                  <div class="gb chat-content max-w-2xl rounded-2xl rounded-tl-md px-4 py-3 text-sm leading-6 text-slate-700" v-html="formatMessage(row.jawaban)" />
                </td>
              </tr>
              </template>
            </tbody>
          </table>
        </div>
      </AdminLoadState>

      <template v-if="!pending && !error && filtered.length" #footer>
        <TablePagination v-model:page="pagination.page.value" v-model:page-size="pagination.pageSize.value" :total="filtered.length" label="pertanyaan" />
      </template>
    </UCard>

    <!-- Form -->
    <UModal v-model:open="formOpen" :dismissible="!saving" :title="editingId ? 'Ubah Pertanyaan' : 'Tambah Pertanyaan'" :ui="{ content: 'sm:max-w-2xl' }">
      <template #body>
        <form id="pertanyaan-form" class="space-y-4" @submit.prevent="submitForm">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Kategori *</label>
            <USelect v-model="form.kategoriId" :items="kategoriOptions" value-key="value" label-key="label" class="w-full sm:w-1/2" />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Pertanyaan *</label>
            <UInput v-model="form.pertanyaan" :maxlength="LIMITS.faqPertanyaan" placeholder="Contoh: Bagaimana cara mendapatkan sertifikat kegiatan VPL?" class="w-full" />
          </div>
          <div>
            <div class="mb-1.5 flex items-center justify-between">
              <label class="text-sm font-medium text-slate-700">Jawaban * <span class="font-normal text-slate-500">— format: **tebal**, daftar "- ", dan tautan</span></label>
              <UButton color="neutral" variant="ghost" size="xs" :icon="showPreview ? 'i-lucide-pencil' : 'i-lucide-eye'" @click="showPreview = !showPreview">
                {{ showPreview ? 'Edit' : 'Pratinjau' }}
              </UButton>
            </div>
            <!-- Aman: formatMessage meng-escape seluruh teks. -->
            <div v-if="showPreview" class="chat-content min-h-40 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700" v-html="previewHtml" />
            <UTextarea
              v-else
              v-model="form.jawaban"
              :rows="8"
              :maxlength="LIMITS.faqJawaban"
              placeholder="Tulis jawaban. Gunakan **tebal**, daftar dengan '- ', dan tautan https://..."
              class="w-full"
            />
            <p class="mt-1 text-right text-xs text-slate-500">{{ form.jawaban.length }}/{{ LIMITS.faqJawaban }}</p>
          </div>
          <USwitch v-model="form.aktif" label="Tampilkan di chatbot" />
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
            form="pertanyaan-form"
            icon="i-lucide-save"
            :loading="saving"
            :disabled="saving || !canSubmit"
          >
            Simpan
          </UButton>
        </div>
      </template>
    </UModal>

    <AdminConfirmDeleteModal
      v-model:open="deleteOpen"
      v-model:processing="deleting"
      title="Hapus pertanyaan?"
      :summary="editingRow?.pertanyaan ?? ''"
      @confirm="confirmDelete"
    />
  </div>
</template>
