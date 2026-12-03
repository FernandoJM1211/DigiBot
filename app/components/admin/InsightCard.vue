<script setup lang="ts">
import { modelLabel } from '#shared/utils/status'
import type {
  InsightKind,
  InsightResponse,
  InsightSuggestionKind,
  InsightTopicStatus,
  MasukanInsight,
  StatistikInsight,
} from '#shared/types/insight'

/**
 * Insight AI (K-27): rangkuman pertanyaan bebas (Statistik, mengikuti periode) atau masukan peserta.
 * Diperbarui otomatis saat dibuka bila sudah > 6 jam dan ada data baru; tombol Rangkum untuk saat itu juga.
 * Semua teks hasil AI ditampilkan sebagai teks biasa (tanpa v-html).
 */
const props = defineProps<{ jenis: InsightKind, hari?: number }>()

const toast = useToast()
const data = ref<InsightResponse | null>(null)
const loading = ref(true)
const generating = ref(false)
const error = ref('')

const query = computed(() => ({ jenis: props.jenis, ...(props.jenis === 'statistik' ? { hari: props.hari } : {}) }))
const unit = computed(() => (props.jenis === 'statistik' ? 'pertanyaan' : 'masukan'))

const statistik = computed(() => (props.jenis === 'statistik' ? data.value?.hasil as StatistikInsight | null : null))
const masukan = computed(() => (props.jenis === 'masukan' ? data.value?.hasil as MasukanInsight | null : null))
const hasResult = computed(() => Boolean(data.value?.hasil))
const newSinceSummary = computed(() => Math.max(0, (data.value?.jumlahData ?? 0) - (data.value?.jumlahDirangkum ?? 0)))

const TOPIC_BADGE: Record<InsightTopicStatus, { label: string, color: 'error' | 'warning' | 'success' }> = {
  BELUM: { label: 'Belum terjawab', color: 'error' },
  SEBAGIAN: { label: 'Sebagian', color: 'warning' },
  TERJAWAB: { label: 'Terjawab', color: 'success' },
}
const SUGGESTION: Record<InsightSuggestionKind, { label: string, icon: string }> = {
  KATEGORI_BARU: { label: 'Kategori baru', icon: 'i-lucide-layout-grid' },
  PERTANYAAN_SIAP_PAKAI: { label: 'Pertanyaan siap pakai', icon: 'i-lucide-message-circle-question' },
  PENGETAHUAN_AI: { label: 'Pengetahuan AI', icon: 'i-lucide-book-open' },
  PERBAIKI_JAWABAN: { label: 'Perbaiki jawaban', icon: 'i-lucide-pencil' },
}

/** Topik/tema & usulan diseragamkan agar template sederhana. */
const topics = computed(() => statistik.value
  ? statistik.value.topik.map((item) => ({ ...item, badge: TOPIC_BADGE[item.status] ?? null }))
  : (masukan.value?.tema ?? []).map((item) => ({ ...item, badge: null })))
const suggestions = computed(() => statistik.value
  ? statistik.value.usulan.map((item) => ({ ...item, label: SUGGESTION[item.jenis]?.label ?? '', icon: SUGGESTION[item.jenis]?.icon ?? 'i-lucide-lightbulb' }))
  : (masukan.value?.usulan ?? []).map((item) => ({ ...item, label: '', icon: 'i-lucide-lightbulb' })))

async function generate(paksa: boolean) {
  generating.value = true
  try {
    const response = await adminFetch<{ data: InsightResponse }>('/api/admin/insight', {
      method: 'POST',
      body: { ...query.value, paksa },
    })
    data.value = response.data
    error.value = ''
    if (paksa) toast.add({ title: 'Rangkuman diperbarui', color: 'success', icon: 'i-lucide-sparkles' })
  } catch (caught) {
    const message = apiErrorMessage(caught, 'Rangkuman gagal dibuat.')
    if (paksa || !hasResult.value) error.value = message
    if (paksa) toast.add({ title: 'Gagal merangkum', description: message, color: 'error', icon: 'i-lucide-circle-x' })
  } finally {
    generating.value = false
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await adminFetch<{ data: InsightResponse }>('/api/admin/insight', { query: query.value })
    data.value = response.data
  } catch (caught) {
    error.value = apiErrorMessage(caught, 'Rangkuman gagal dimuat.')
  } finally {
    loading.value = false
  }
  // Otomatis: dibuat/diperbarui bila belum ada, atau sudah > 6 jam dan ada data baru.
  if (data.value?.perluDiperbarui) await generate(false)
}

watch(() => props.hari, load)
onMounted(load)
</script>

<template>
  <UCard class="gb shadow-sm shadow-brand-a/5 ring-0">
    <template #header>
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="flex items-center gap-2 font-semibold text-slate-900">
            <UIcon name="i-lucide-sparkles" class="icon-brand size-5" />
            {{ jenis === 'statistik' ? 'Insight Pertanyaan Peserta' : 'Insight Masukan' }}
          </h2>
          <p class="mt-1 text-sm text-slate-600">
            {{ jenis === 'statistik'
              ? 'Rangkuman AI dari pertanyaan bebas pada periode ini: topik yang sering ditanyakan dan konten yang perlu ditambah.'
              : 'Rangkuman AI dari masukan peserta (tanpa yang diarsipkan): tema yang sering muncul dan usulan perbaikan.' }}
          </p>
        </div>
        <UButton
          icon="i-lucide-sparkles"
          size="sm"
          :loading="generating"
          :disabled="generating || loading || !data?.jumlahData"
          @click="generate(true)"
        >
          Rangkum
        </UButton>
      </div>
    </template>

    <!-- Memuat / membuat pertama kali -->
    <div v-if="loading || (generating && !hasResult)" class="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
      <UIcon name="i-lucide-loader-circle" class="icon-brand size-5 animate-spin" />
      {{ generating ? `AI sedang merangkum ${unit} ...` : 'Memuat rangkuman ...' }}
    </div>

    <UAlert v-else-if="error && !hasResult" color="warning" variant="subtle" icon="i-lucide-circle-alert" :description="error" />

    <div v-else-if="!hasResult" class="py-8 text-center text-sm text-slate-500">
      {{ jenis === 'statistik' ? 'Belum ada pertanyaan bebas pada periode ini.' : 'Belum ada masukan untuk dirangkum.' }}
    </div>

    <div v-else class="space-y-6" :class="{ 'opacity-60 transition-opacity': generating }">
      <!-- Ringkasan -->
      <p class="gb gb-soft rounded-xl px-4 py-3 text-sm leading-6 text-slate-700">
        {{ statistik?.ringkasan ?? masukan?.ringkasan }}
      </p>

      <div class="grid gap-6 lg:grid-cols-2">
        <!-- Topik / tema -->
        <section>
          <h3 class="mb-3 text-sm font-semibold text-slate-900">
            {{ jenis === 'statistik' ? 'Topik yang Sering Ditanyakan' : 'Tema Masukan' }}
          </h3>
          <ol v-if="topics.length" class="space-y-3">
            <li v-for="(item, index) in topics" :key="index" class="rounded-xl border border-slate-200 px-4 py-3">
              <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span class="font-medium text-slate-900">{{ index + 1 }}. {{ item.judul }}</span>
                <span class="text-xs text-slate-500">{{ formatNumber(item.jumlah) }} {{ unit }}</span>
                <UBadge v-if="item.badge" :color="item.badge.color" variant="subtle" size="sm">{{ item.badge.label }}</UBadge>
              </div>
              <ul v-if="item.contoh.length" class="mt-2 space-y-1">
                <li v-for="(example, exampleIndex) in item.contoh" :key="exampleIndex" class="truncate text-xs italic text-slate-500" :title="example">
                  “{{ example }}”
                </li>
              </ul>
            </li>
          </ol>
          <p v-else class="text-sm text-slate-500">Tidak ada topik menonjol.</p>
        </section>

        <!-- Usulan -->
        <section>
          <h3 class="mb-3 text-sm font-semibold text-slate-900">
            {{ jenis === 'statistik' ? 'Usulan Konten' : 'Usulan Perbaikan' }}
          </h3>
          <ul v-if="suggestions.length" class="space-y-3">
            <li v-for="(item, index) in suggestions" :key="index" class="flex gap-3 rounded-xl border border-slate-200 px-4 py-3">
              <div class="gb gb-soft flex size-8 shrink-0 items-center justify-center rounded-lg">
                <UIcon :name="item.icon" class="icon-brand size-4" />
              </div>
              <div class="min-w-0">
                <p v-if="item.label" class="text-xs font-medium text-brand-a-ink">{{ item.label }}</p>
                <p class="font-medium text-slate-900">{{ item.judul }}</p>
                <p class="mt-0.5 text-sm text-slate-600">{{ item.alasan }}</p>
              </div>
            </li>
          </ul>
          <p v-else class="text-sm text-slate-500">Belum ada usulan.</p>
        </section>
      </div>
    </div>

    <template v-if="hasResult && data" #footer>
      <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        <UIcon name="i-lucide-info" class="size-3.5" />
        <span>Dibuat AI dari {{ formatNumber(data.jumlahDirangkum) }} {{ unit }} · {{ formatDateTime(data.diperbarui) }} · {{ modelLabel(data.model) }}.</span>
        <span v-if="newSinceSummary > 0" class="font-medium text-slate-700">{{ formatNumber(newSinceSummary) }} {{ unit }} baru belum dirangkum.</span>
        <span>Diperbarui otomatis tiap 6 jam bila ada data baru. Periksa data aslinya sebelum bertindak.</span>
      </p>
    </template>
  </UCard>
</template>
