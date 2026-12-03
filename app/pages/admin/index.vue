<script setup lang="ts">
import { modelLabel } from '#shared/utils/status'
import type { AttentionReason, StatsResult } from '~~/server/services/stats.service'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Statistik' })

const periodItems = [
  { label: '7 hari terakhir', value: 7 },
  { label: '30 hari terakhir', value: 30 },
  { label: '90 hari terakhir', value: 90 },
]
const period = ref(7)

const stats = ref<StatsResult | null>(null)
const pending = ref(true)
const error = ref('')

async function load() {
  pending.value = true
  error.value = ''
  try {
    const response = await adminFetch<{ data: StatsResult }>('/api/admin/statistik', { query: { hari: period.value } })
    stats.value = response.data
  } catch (caught) {
    error.value = apiErrorMessage(caught, 'Statistik gagal dimuat.')
  } finally {
    pending.value = false
  }
}

onMounted(load)
watch(period, load)

const summary = computed(() => stats.value?.ringkasan)

/** Paginasi tabel "Perlu Perhatian" (K-26). */
const attentionItems = computed(() => stats.value?.perluPerhatian ?? [])
const attentionPagination = useTablePagination(attentionItems)
watch(period, () => attentionPagination.reset())

const percentOf = (value: number, total: number) => (total > 0 ? formatPercent(value, total) : '')

/** Kartu ringkasan: label, angka utama, persentase kecil (opsional) (docs/08 K-16). */
const tiles = computed(() => {
  const s = summary.value
  if (!s) return []
  const rated = s.suka + s.tidakSuka
  return [
    { label: 'Total Pertanyaan', value: formatNumber(s.total), percent: '' },
    { label: 'Dijawab AI', value: formatNumber(s.dijawabAi), percent: percentOf(s.dijawabAi, s.total) },
    { label: 'Tidak Bisa Dijawab', value: formatNumber(s.tidakBisaDijawab), percent: percentOf(s.tidakBisaDijawab, s.total) },
    { label: 'Penilaian', value: rated > 0 ? formatPercent(s.suka, rated) : '–', percent: '' },
    { label: 'Pengguna', value: formatNumber(s.pengguna), percent: '' },
  ]
})

const ATTENTION_BADGE: Record<AttentionReason, { label: string, color: 'warning' | 'error' | 'info' }> = {
  TIDAK_ADA_DI_BAHAN: { label: 'Tidak ada di bahan', color: 'warning' },
  KUOTA_EROR: { label: 'Kuota/eror', color: 'error' },
  TIDAK_MEMBANTU: { label: 'Dinilai tidak membantu', color: 'error' },
  FAQ_TIDAK_SESUAI: { label: 'FAQ tidak sesuai', color: 'info' },
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-8">
    <AdminPageHeader eyebrow="Dasbor" title="Statistik Chatbot" description="Ringkasan pemakaian DigiBot oleh peserta.">
      <USelect v-model="period" :items="periodItems" value-key="value" label-key="label" class="w-48" aria-label="Periode" />
      <UButton color="neutral" variant="outline" icon="i-lucide-refresh-cw" :loading="pending" @click="load">Muat Ulang</UButton>
    </AdminPageHeader>

    <UCard v-if="pending && !stats" class="gb shadow-sm shadow-brand-a/5 ring-0">
      <AdminLoadState :pending="true" error="" :empty="false" empty-title="" />
    </UCard>

    <UCard v-else-if="error" class="gb shadow-sm shadow-brand-a/5 ring-0">
      <AdminLoadState :pending="false" :error="error" :empty="false" empty-title="" @retry="load" />
    </UCard>

    <template v-else-if="stats && summary">
      <!-- Ringkasan -->
      <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <!-- Judul boleh dua baris; angka didorong ke bawah agar sejajar di semua kartu. -->
        <UCard
          v-for="tile in tiles"
          :key="tile.label"
          class="gb gb-spin-hover flex flex-col shadow-sm shadow-brand-a/5 ring-0 transition hover:-translate-y-0.5 hover:shadow-md"
          :ui="{ body: 'flex flex-1 flex-col' }"
        >
          <p class="text-sm leading-5 text-slate-600">{{ tile.label }}</p>
          <p class="mt-auto flex flex-wrap items-baseline gap-x-1.5 pt-3">
            <span class="text-3xl font-bold leading-none tracking-tight text-slate-900">{{ tile.value }}</span>
            <span v-if="tile.percent" class="text-sm font-medium text-slate-500">{{ tile.percent }}</span>
          </p>
        </UCard>
      </section>

      <!-- Grafik harian -->
      <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
        <template #header>
          <h2 class="font-semibold text-slate-900">Pertanyaan per Hari</h2>
          <p class="mt-1 text-sm text-slate-600">Arahkan kursor ke batang untuk melihat rincian.</p>
        </template>
        <AdminDailyChart :days="stats.perHari" />
      </UCard>

      <div class="grid gap-6 lg:grid-cols-3">
        <!-- Pertanyaan teratas -->
        <UCard class="gb shadow-sm shadow-brand-a/5 ring-0 lg:col-span-2">
          <template #header>
            <h2 class="font-semibold text-slate-900">Pertanyaan Paling Sering</h2>
            <p class="mt-1 text-sm text-slate-600">Pertanyaan siap pakai yang paling banyak dipilih.</p>
          </template>
          <AdminLoadState :pending="false" error="" :empty="stats.pertanyaanTeratas.length === 0" empty-title="Belum Ada Data" empty-icon="i-lucide-bar-chart-3">
            <div class="overflow-x-auto">
              <table class="w-full min-w-[560px] table-fixed text-left text-sm">
                <thead class="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th class="px-4 py-3 font-semibold text-brand-a-ink">Pertanyaan</th>
                    <th class="w-32 px-4 py-3 font-semibold text-brand-a-ink">Kategori</th>
                    <th class="w-20 px-4 py-3 text-center font-semibold text-brand-a-ink">Jumlah</th>
                    <th class="w-24 px-4 py-3 text-center font-semibold text-brand-a-ink">👍 / 👎</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">
                  <tr v-for="item in stats.pertanyaanTeratas" :key="item.id">
                    <td class="truncate px-4 py-3 text-slate-800" :title="item.pertanyaan">{{ item.pertanyaan }}</td>
                    <td class="truncate px-4 py-3 text-slate-600">{{ item.kategori }}</td>
                    <td class="px-4 py-3 text-center font-semibold text-slate-900">{{ formatNumber(item.jumlah) }}</td>
                    <td class="px-4 py-3 text-center text-slate-600">{{ item.suka }} / {{ item.tidak }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </AdminLoadState>
        </UCard>

        <!-- Kategori & model -->
        <div class="space-y-6">
          <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
            <template #header>
              <h2 class="font-semibold text-slate-900">Kategori Terpopuler</h2>
            </template>
            <p v-if="stats.kategoriTeratas.length === 0" class="text-sm text-slate-600">Belum ada data.</p>
            <ul v-else class="space-y-3">
              <li v-for="item in stats.kategoriTeratas" :key="item.id" class="space-y-1">
                <div class="flex justify-between gap-2 text-sm">
                  <span class="truncate text-slate-800">{{ item.nama }}</span>
                  <span class="shrink-0 font-semibold text-slate-900">{{ formatNumber(item.jumlah) }}</span>
                </div>
                <div class="h-1.5 rounded-full bg-slate-100">
                  <div class="h-full rounded-full bg-gradient-to-r from-brand-a to-brand-b" :style="{ width: `${(item.jumlah / (stats.kategoriTeratas[0]?.jumlah || 1)) * 100}%` }" />
                </div>
              </li>
            </ul>
          </UCard>

          <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
            <template #header>
              <h2 class="font-semibold text-slate-900">Sumber Jawaban Bebas</h2>
              <p class="mt-1 text-sm text-slate-600">Asal jawaban untuk pertanyaan yang diketik peserta.</p>
            </template>
            <p v-if="stats.pemakaianModel.length === 0" class="text-sm text-slate-600">Belum ada pertanyaan bebas.</p>
            <ul v-else class="divide-y divide-slate-100 text-sm">
              <li v-for="item in stats.pemakaianModel" :key="item.model" class="flex justify-between gap-2 py-2">
                <span class="truncate text-slate-700" :title="item.model">{{ modelLabel(item.model) }}</span>
                <span class="font-semibold text-slate-900">{{ formatNumber(item.jumlah) }}</span>
              </li>
            </ul>
          </UCard>
        </div>
      </div>

      <!-- Perlu perhatian -->
      <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
        <template #header>
          <h2 class="font-semibold text-slate-900">Pertanyaan Bebas yang Perlu Perhatian</h2>
          <p class="mt-1 text-sm text-slate-600">Tidak terjawab, dinilai tidak membantu, atau hasil FAQ-nya ditolak peserta. Jadikan bahan untuk menambah pertanyaan siap pakai atau pengetahuan AI.</p>
        </template>
        <AdminLoadState
          :pending="false"
          error=""
          :empty="stats.perluPerhatian.length === 0"
          empty-title="Semua Aman"
          empty-description="Belum ada pertanyaan bebas yang gagal dijawab pada periode ini."
          empty-icon="i-lucide-circle-check"
        >
          <div class="overflow-x-auto">
            <table class="w-full min-w-[720px] table-fixed text-left text-sm">
              <thead class="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th class="w-44 px-4 py-3 font-semibold text-brand-a-ink">Waktu</th>
                  <th class="px-4 py-3 font-semibold text-brand-a-ink">Pertanyaan</th>
                  <th class="w-52 px-4 py-3 text-center font-semibold text-brand-a-ink">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                <tr v-for="item in attentionPagination.items.value" :key="item.id">
                  <td class="px-4 py-3 text-slate-600">{{ formatDateTime(item.created_at) }}</td>
                  <td class="truncate px-4 py-3 text-slate-800" :title="item.pertanyaan">{{ item.pertanyaan }}</td>
                  <td class="px-4 py-3 text-center">
                    <UBadge :color="ATTENTION_BADGE[item.alasan].color" variant="subtle">
                      {{ ATTENTION_BADGE[item.alasan].label }}
                    </UBadge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </AdminLoadState>
        <template v-if="attentionItems.length" #footer>
          <TablePagination
            v-model:page="attentionPagination.page.value"
            v-model:page-size="attentionPagination.pageSize.value"
            :total="attentionItems.length"
            label="pertanyaan"
          />
        </template>
      </UCard>

      <!-- Insight AI dari pertanyaan bebas, mengikuti periode (K-27) -->
      <AdminInsightCard jenis="statistik" :hari="period" />
    </template>
  </div>
</template>
