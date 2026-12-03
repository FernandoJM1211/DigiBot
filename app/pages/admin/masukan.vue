<script setup lang="ts">
import { MASUKAN_RATINGS, MASUKAN_STATUS, MASUKAN_STATUS_LABEL, type MasukanStatus } from '#shared/utils/status'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Masukan' })

type Row = {
  masukan_id: string
  pesan: string
  penilaian: string
  status: string
  created_at: string
}

const toast = useToast()
const { items, pending, error, reload } = useAdminList<Row>('/api/admin/masukan', 'Masukan')
const { refresh: refreshBadge } = useMasukanBaru()

const ratingOf = (value: string) => MASUKAN_RATINGS.find((rating) => rating.value === value)

/* ----------------------------- ringkasan ----------------------------- */

const rated = computed(() => items.value.filter((item) => ratingOf(item.penilaian)))
const average = computed(() => (rated.value.length
  ? rated.value.reduce((total, item) => total + Number(item.penilaian), 0) / rated.value.length
  : 0))
const averageEmoji = computed(() => MASUKAN_RATINGS[Math.min(3, Math.max(0, Math.round(average.value) - 1))]?.emoji ?? '')
const distribution = computed(() => MASUKAN_RATINGS.map((rating) => ({
  ...rating,
  count: rated.value.filter((item) => item.penilaian === rating.value).length,
})))
const countBaru = computed(() => items.value.filter((item) => item.status === MASUKAN_STATUS.BARU).length)

/* ------------------------- filter & pencarian ------------------------- */

const search = ref('')
const filterStatus = ref<'AKTIF' | 'SEMUA' | MasukanStatus>('AKTIF')
const filterItems = [
  { label: 'Baru & dibaca', value: 'AKTIF' },
  { label: 'Baru', value: MASUKAN_STATUS.BARU },
  { label: 'Dibaca', value: MASUKAN_STATUS.DIBACA },
  { label: 'Arsip', value: MASUKAN_STATUS.ARSIP },
  { label: 'Semua', value: 'SEMUA' },
]

const filtered = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return items.value.filter((item) =>
    (filterStatus.value === 'SEMUA'
      || (filterStatus.value === 'AKTIF' ? item.status !== MASUKAN_STATUS.ARSIP : item.status === filterStatus.value))
    && (!keyword || item.pesan.toLowerCase().includes(keyword)))
})
const pagination = useTablePagination(filtered)
watch([search, filterStatus], () => pagination.reset())

const STATUS_COLOR: Record<string, 'primary' | 'neutral' | 'warning'> = {
  BARU: 'warning',
  DIBACA: 'neutral',
  ARSIP: 'neutral',
}

/* ------------------------------- aksi ------------------------------- */

/** Baris yang pesannya sedang dibuka. */
const expandedId = ref<string | null>(null)
const busyId = ref<string | null>(null)

async function setStatus(row: Row, status: MasukanStatus, { silent = false } = {}) {
  busyId.value = row.masukan_id
  try {
    await adminFetch(`/api/admin/masukan/${row.masukan_id}`, { method: 'PATCH', body: { status } })
    row.status = status
    if (!silent) {
      toast.add({
        title: status === MASUKAN_STATUS.ARSIP ? 'Masukan diarsipkan' : 'Masukan dikembalikan',
        color: 'success',
        icon: 'i-lucide-circle-check',
      })
    }
    refreshBadge()
  } catch (caught) {
    toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(caught), color: 'error', icon: 'i-lucide-circle-x' })
  } finally {
    busyId.value = null
  }
}

/** Membuka pesan lengkap; masukan BARU otomatis ditandai DIBACA. */
function toggleExpanded(row: Row) {
  expandedId.value = expandedId.value === row.masukan_id ? null : row.masukan_id
  if (expandedId.value && row.status === MASUKAN_STATUS.BARU) setStatus(row, MASUKAN_STATUS.DIBACA, { silent: true })
}

function reloadAll() {
  reload()
  refreshBadge()
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-6">
    <AdminPageHeader
      eyebrow="Umpan Balik"
      title="Masukan Pengguna"
      description="Pendapat dan saran dari peserta lewat tombol Beri Masukan di chatbot."
    />

    <!-- Ringkasan -->
    <section v-if="!pending && !error" class="grid gap-4 sm:grid-cols-3">
      <UCard class="gb flex flex-col shadow-sm shadow-brand-a/5 ring-0" :ui="{ body: 'flex flex-1 flex-col' }">
        <p class="text-sm text-slate-600">Total Masukan</p>
        <p class="mt-auto flex items-baseline gap-1.5 pt-3">
          <span class="text-3xl font-bold leading-none tracking-tight text-slate-900">{{ formatNumber(items.length) }}</span>
          <span v-if="countBaru" class="text-sm font-medium text-slate-500">{{ formatNumber(countBaru) }} baru</span>
        </p>
      </UCard>
      <UCard class="gb flex flex-col shadow-sm shadow-brand-a/5 ring-0" :ui="{ body: 'flex flex-1 flex-col' }">
        <p class="text-sm text-slate-600">Rata-rata Penilaian</p>
        <p class="mt-auto flex items-baseline gap-1.5 pt-3">
          <template v-if="rated.length">
            <span class="text-3xl leading-none" aria-hidden="true">{{ averageEmoji }}</span>
            <span class="text-3xl font-bold leading-none tracking-tight text-slate-900">{{ average.toLocaleString('id-ID', { maximumFractionDigits: 1 }) }}</span>
            <span class="text-sm font-medium text-slate-500">/ 4</span>
          </template>
          <span v-else class="text-3xl font-bold leading-none text-slate-900">–</span>
        </p>
      </UCard>
      <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
        <p class="text-sm text-slate-600">Sebaran Penilaian <span class="text-slate-400">({{ formatNumber(rated.length) }})</span></p>
        <div class="mt-3 grid grid-cols-4 gap-2 text-center">
          <div v-for="item in distribution" :key="item.value" :title="item.label">
            <p class="text-xl" aria-hidden="true">{{ item.emoji }}</p>
            <p class="text-sm font-semibold text-slate-900">{{ formatNumber(item.count) }}</p>
            <p class="sr-only">{{ item.label }}</p>
          </div>
        </div>
      </UCard>
    </section>

    <!-- Insight AI dari masukan (K-27) -->
    <AdminInsightCard v-if="!pending && !error && items.length" jenis="masukan" />

    <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
      <template #header>
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="font-semibold text-slate-900">Daftar Masukan</h2>
            <p class="mt-1 text-sm text-slate-600">Klik pesan untuk membaca lengkap. Arsipkan yang sudah ditindaklanjuti.</p>
          </div>
          <UButton color="neutral" variant="outline" size="sm" icon="i-lucide-refresh-cw" @click="reloadAll">Muat Ulang</UButton>
        </div>
        <div class="mt-4 flex flex-wrap gap-3 rounded-xl gb gb-soft p-3">
          <UInput v-model="search" icon="i-lucide-search" placeholder="Cari isi pesan ..." class="w-full sm:w-80" />
          <USelect v-model="filterStatus" :items="filterItems" value-key="value" label-key="label" class="w-full sm:w-56" aria-label="Filter status" />
        </div>
      </template>

      <AdminLoadState
        :pending="pending"
        :error="error"
        :empty="filtered.length === 0"
        :empty-title="items.length ? 'Tidak Ada yang Cocok' : 'Belum Ada Masukan'"
        empty-description="Masukan dari peserta akan tampil di sini."
        empty-icon="i-lucide-message-square-heart"
        @retry="reloadAll"
      >
        <div class="overflow-x-auto">
          <table class="w-full min-w-[820px] table-fixed text-left text-sm">
            <thead class="border-b border-slate-200 bg-slate-50">
              <tr>
                <th class="w-14 px-4 py-3 font-semibold text-brand-a-ink">No.</th>
                <th class="w-44 px-4 py-3 font-semibold text-brand-a-ink">Waktu</th>
                <th class="w-32 px-4 py-3 text-center font-semibold text-brand-a-ink">Penilaian</th>
                <th class="px-4 py-3 font-semibold text-brand-a-ink">Pesan</th>
                <th class="w-28 px-4 py-3 text-center font-semibold text-brand-a-ink">Status</th>
                <th class="w-20 px-4 py-3 text-center font-semibold text-brand-a-ink">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              <tr v-for="(row, index) in pagination.items.value" :key="row.masukan_id" class="align-top" :class="row.status === MASUKAN_STATUS.BARU ? 'bg-brand-a/[0.03]' : ''">
                <td class="px-4 py-3 text-slate-600">{{ pagination.offset.value + index + 1 }}</td>
                <td class="px-4 py-3 text-slate-700">{{ formatDateTime(row.created_at) }}</td>
                <td class="px-4 py-3 text-center">
                  <span v-if="ratingOf(row.penilaian)" class="inline-flex items-center gap-1.5 text-slate-700" :title="ratingOf(row.penilaian)?.label">
                    <span class="text-lg leading-none" aria-hidden="true">{{ ratingOf(row.penilaian)?.emoji }}</span>
                    <span class="text-xs">{{ ratingOf(row.penilaian)?.label }}</span>
                  </span>
                  <span v-else class="text-slate-400">–</span>
                </td>
                <td class="px-4 py-3">
                  <button
                    type="button"
                    class="group flex w-full min-w-0 items-start gap-2 text-left"
                    :aria-expanded="expandedId === row.masukan_id"
                    :title="expandedId === row.masukan_id ? 'Tutup pesan' : 'Baca pesan'"
                    @click="toggleExpanded(row)"
                  >
                    <!-- Teks polos (tanpa v-html): aman dari skrip. -->
                    <span
                      class="min-w-0 flex-1 text-slate-800 group-hover:text-brand-a-ink"
                      :class="[
                        expandedId === row.masukan_id ? 'whitespace-pre-line break-words' : 'truncate',
                        row.status === MASUKAN_STATUS.BARU ? 'font-semibold' : '',
                      ]"
                    >{{ row.pesan }}</span>
                    <UIcon
                      name="i-lucide-chevron-down"
                      class="mt-0.5 size-4 shrink-0 text-slate-400 transition-transform group-hover:text-slate-700"
                      :class="{ 'rotate-180': expandedId === row.masukan_id }"
                    />
                  </button>
                </td>
                <td class="px-4 py-3 text-center">
                  <UBadge :color="STATUS_COLOR[row.status] ?? 'neutral'" variant="subtle">
                    {{ MASUKAN_STATUS_LABEL[row.status as MasukanStatus] ?? row.status }}
                  </UBadge>
                </td>
                <td class="px-4 py-3 text-center">
                  <UButton
                    v-if="row.status === MASUKAN_STATUS.ARSIP"
                    square
                    color="neutral"
                    variant="outline"
                    icon="i-lucide-archive-restore"
                    aria-label="Kembalikan"
                    title="Kembalikan"
                    :loading="busyId === row.masukan_id"
                    @click="setStatus(row, MASUKAN_STATUS.DIBACA)"
                  />
                  <UButton
                    v-else
                    square
                    icon="i-lucide-archive"
                    aria-label="Arsipkan"
                    title="Arsipkan"
                    :loading="busyId === row.masukan_id"
                    @click="setStatus(row, MASUKAN_STATUS.ARSIP)"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </AdminLoadState>

      <template v-if="!pending && !error && filtered.length" #footer>
        <TablePagination v-model:page="pagination.page.value" v-model:page-size="pagination.pageSize.value" :total="filtered.length" label="masukan" />
      </template>
    </UCard>
  </div>
</template>
