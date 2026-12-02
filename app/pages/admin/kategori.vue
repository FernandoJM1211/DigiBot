<script setup lang="ts">
import { CONTENT_STATUS } from '#shared/utils/status'
import { CATEGORY_ICONS, DEFAULT_CATEGORY_ICON } from '#shared/utils/icons'
import { LIMITS } from '#shared/utils/limits'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Kategori' })

type Row = {
  kategori_id: string
  nama: string
  deskripsi: string
  ikon: string
  urutan: string
  status: string
  jumlah_pertanyaan: number
}

const { items, pending, error, reload, setStatus, save } = useAdminList<Row>('/api/admin/kategori', 'Kategori')

const search = ref('')
const filtered = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return keyword ? items.value.filter((item) => item.nama.toLowerCase().includes(keyword)) : items.value
})
const pagination = useTablePagination(filtered)
watch(search, () => pagination.reset())

/* --------------------------- seret-lepas --------------------------- */

// Urutan card di chatbot diatur dengan menyeret baris (K-17). Dimatikan saat mencari agar posisi tidak membingungkan.
const reorder = useRowReorder({ items, list: () => filtered.value, getId: (row) => row.kategori_id, url: '/api/admin/kategori/urutan', reload })
const canReorder = computed(() => !search.value.trim() && items.value.length > 1)

/* ------------------------------ form ------------------------------ */

const selectedIconLabel = computed(() => CATEGORY_ICONS.find((icon) => icon.value === form.ikon)?.label ?? '')
const formOpen = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const editingRow = ref<Row | null>(null)
const form = reactive({ nama: '', deskripsi: '', ikon: DEFAULT_CATEGORY_ICON as string, aktif: true })

function openForm(row?: Row) {
  editingId.value = row?.kategori_id ?? null
  editingRow.value = row ?? null
  form.nama = row?.nama ?? ''
  form.deskripsi = row?.deskripsi ?? ''
  form.ikon = row?.ikon || DEFAULT_CATEGORY_ICON
  form.aktif = row ? row.status === CONTENT_STATUS.ACTIVE : true
  formOpen.value = true
}

async function submitForm() {
  saving.value = true
  const ok = await save(editingId.value, {
    nama: form.nama,
    deskripsi: form.deskripsi,
    ikon: form.ikon,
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
  const ok = await setStatus(editingRow.value.kategori_id, CONTENT_STATUS.DELETED)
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
      title="Kategori Pertanyaan"
      description="Kategori tampil sebagai card di awal percakapan. Kategori tanpa pertanyaan aktif tidak ditampilkan."
    >
      <UButton icon="i-lucide-plus" @click="openForm()">Tambah</UButton>
    </AdminPageHeader>

    <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
      <template #header>
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="font-semibold text-slate-900">Daftar Kategori</h2>
            <p class="mt-1 text-sm text-slate-600">Seret baris lewat ikon <UIcon name="i-lucide-grip-vertical" class="inline-block size-4 align-text-bottom" /> untuk mengatur urutan card di chatbot.</p>
          </div>
          <UButton color="neutral" variant="outline" size="sm" icon="i-lucide-refresh-cw" @click="reload">Muat Ulang</UButton>
        </div>
        <div class="mt-4 rounded-xl gb gb-soft p-3">
          <UInput v-model="search" icon="i-lucide-search" placeholder="Cari kategori ..." class="w-full sm:w-80" />
        </div>
      </template>

      <AdminLoadState
        :pending="pending"
        :error="error"
        :empty="filtered.length === 0"
        empty-title="Belum Ada Kategori"
        empty-description="Tambahkan kategori pertama, misalnya VPL."
        empty-icon="i-lucide-layout-grid"
        @retry="reload"
      >
        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] table-fixed text-left text-sm">
            <thead class="border-b border-slate-200 bg-slate-50">
              <tr>
                <th class="w-12 px-2 py-3" aria-label="Seret" />
                <th class="w-14 px-4 py-3 font-semibold text-brand-a-ink">No.</th>
                <th class="px-4 py-3 font-semibold text-brand-a-ink">Kategori</th>
                <th class="w-40 px-4 py-3 text-center font-semibold text-brand-a-ink">Jumlah Pertanyaan</th>
                <th class="w-28 px-4 py-3 text-center font-semibold text-brand-a-ink">Status</th>
                <th class="w-20 px-4 py-3 text-center font-semibold text-brand-a-ink">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              <tr
                v-for="(row, index) in pagination.items.value"
                :key="row.kategori_id"
                v-bind="reorder.rowAttrs(pagination.offset.value + index, canReorder)"
                class="transition-colors"
                :class="reorder.rowClass(pagination.offset.value + index)"
              >
                <td class="px-2 py-3 text-center">
                  <AdminDragHandle :enabled="canReorder" disabled-hint="Kosongkan pencarian untuk mengubah urutan" />
                </td>
                <td class="px-4 py-3 text-slate-600">{{ pagination.offset.value + index + 1 }}</td>
                <td class="px-4 py-3">
                  <div class="flex items-center gap-3">
                    <div class="gb gb-soft flex size-9 shrink-0 items-center justify-center rounded-lg">
                      <UIcon :name="row.ikon || DEFAULT_CATEGORY_ICON" class="icon-brand size-5" />
                    </div>
                    <div class="min-w-0">
                      <p class="truncate font-semibold text-slate-900" :title="row.nama">{{ row.nama }}</p>
                      <p class="truncate text-xs text-slate-600" :title="row.deskripsi">{{ row.deskripsi || '-' }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-4 py-3 text-center text-slate-700">{{ row.jumlah_pertanyaan }}</td>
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
        <TablePagination v-model:page="pagination.page.value" v-model:page-size="pagination.pageSize.value" :total="filtered.length" label="kategori" />
      </template>
    </UCard>

    <!-- Form -->
    <UModal v-model:open="formOpen" :dismissible="!saving" :title="editingId ? 'Ubah Kategori' : 'Tambah Kategori'">
      <template #body>
        <form id="kategori-form" class="space-y-4" @submit.prevent="submitForm">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Nama Kategori *</label>
            <UInput v-model="form.nama" :maxlength="LIMITS.kategoriNama" placeholder="Contoh: VPL" class="w-full" />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Deskripsi Singkat</label>
            <UInput v-model="form.deskripsi" :maxlength="LIMITS.kategoriDeskripsi" placeholder="Contoh: Sertifikat, absensi, dan jadwal VPL" class="w-full" />
          </div>
          <div>
            <p id="ikon-label" class="mb-1.5 text-sm font-medium text-slate-700">
              Ikon <span class="font-normal text-slate-500">— {{ selectedIconLabel }}</span>
            </p>
            <!-- Semua ikon langsung terlihat; klik untuk memilih. -->
            <div role="radiogroup" aria-labelledby="ikon-label" class="grid grid-cols-7 gap-2">
              <button
                v-for="icon in CATEGORY_ICONS"
                :key="icon.value"
                type="button"
                role="radio"
                :aria-checked="form.ikon === icon.value"
                :aria-label="icon.label"
                :title="icon.label"
                class="flex aspect-square items-center justify-center rounded-xl transition"
                :class="form.ikon === icon.value
                  ? 'gb gb-strong gb-soft shadow-sm shadow-brand-a/20'
                  : 'border-[1.5px] border-slate-200 text-slate-500 hover:border-brand-a/40 hover:bg-brand-a/5 hover:text-slate-800'"
                @click="form.ikon = icon.value"
              >
                <UIcon :name="icon.value" class="size-5" :class="{ 'icon-brand': form.ikon === icon.value }" />
              </button>
            </div>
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
          <UButton type="submit" form="kategori-form" icon="i-lucide-save" :loading="saving" :disabled="saving || !form.nama.trim()">Simpan</UButton>
        </div>
      </template>
    </UModal>

    <AdminConfirmDeleteModal
      v-model:open="deleteOpen"
      v-model:processing="deleting"
      title="Hapus kategori?"
      :summary="`${editingRow?.nama ?? ''} — pertanyaan di dalamnya ikut tersembunyi dari chatbot.`"
      @confirm="confirmDelete"
    />
  </div>
</template>
