<script setup lang="ts">
/**
 * Grafik batang jumlah pertanyaan per hari (satu seri; rincian Pilihan/Bebas di tooltip).
 * Kolom hover selebar slot hari (lebih besar dari batangnya) dan bisa difokus dengan keyboard.
 * Tabel tersembunyi tersedia untuk pembaca layar.
 */
type Day = { tanggal: string, faq: number, bebas: number }

const props = defineProps<{ days: Day[] }>()

const totals = computed(() => props.days.map((day) => day.faq + day.bebas))
/** Skala dibulatkan ke atas agar garis bantu jatuh di angka rapi. */
const maxValue = computed(() => {
  const max = Math.max(...totals.value, 0)
  if (max <= 4) return 4
  const step = 10 ** Math.floor(Math.log10(max))
  return Math.ceil(max / (step / 2)) * (step / 2)
})

const active = ref<number | null>(null)
const activeDay = computed(() => (active.value === null ? null : props.days[active.value] ?? null))

/** Label sumbu X: awal, tengah, akhir (menghindari tumpukan label). */
const tickIndexes = computed(() => {
  const last = props.days.length - 1
  return new Set([0, Math.floor(last / 2), last])
})
</script>

<template>
  <div>
    <div class="relative h-56">
      <!-- Garis bantu (redup) -->
      <div class="pointer-events-none absolute inset-0 flex flex-col justify-between pb-6">
        <div v-for="ratio in [1, 0.5, 0]" :key="ratio" class="flex items-center gap-2">
          <span class="w-8 shrink-0 text-right text-[11px] text-slate-500">{{ formatNumber(Math.round(maxValue * ratio)) }}</span>
          <div class="h-px flex-1 bg-slate-200" />
        </div>
      </div>

      <!-- Batang -->
      <div class="absolute inset-y-0 left-10 right-0 flex items-end pb-6" @mouseleave="active = null">
        <div
          v-for="(day, index) in days"
          :key="day.tanggal"
          class="relative flex h-full flex-1 items-end justify-center px-px outline-none"
          tabindex="0"
          :aria-label="`${formatLongDay(day.tanggal)}: ${totals[index]} pertanyaan`"
          @mouseenter="active = index"
          @focus="active = index"
          @blur="active = null"
        >
          <div
            class="w-full max-w-7 rounded-t-[4px] bg-gradient-to-t from-brand-a to-brand-b transition"
            :class="active === index ? 'brightness-90 saturate-150' : ''"
            :style="{ height: `${((totals[index] ?? 0) / maxValue) * 100}%`, minHeight: totals[index] ? '2px' : '0' }"
          />
          <span
            v-if="tickIndexes.has(index)"
            class="absolute -bottom-6 whitespace-nowrap text-[11px] text-slate-500"
          >{{ formatShortDay(day.tanggal) }}</span>
        </div>
      </div>

      <!-- Tooltip -->
      <div
        v-if="activeDay && active !== null"
        class="gb pointer-events-none absolute top-0 z-10 w-44 -translate-x-1/2 rounded-xl p-3 text-xs shadow-lg shadow-brand-a/10"
        :style="{ left: `clamp(5.5rem, calc(2.5rem + (100% - 2.5rem) * ${(active + 0.5) / days.length}), calc(100% - 5.5rem))` }"
      >
        <p class="font-semibold text-slate-900">{{ formatLongDay(activeDay.tanggal) }}</p>
        <div class="mt-2 space-y-1 text-slate-600">
          <div class="flex justify-between"><span>Total</span><span class="font-semibold text-slate-900">{{ formatNumber(activeDay.faq + activeDay.bebas) }}</span></div>
          <div class="flex justify-between"><span>Pilihan</span><span>{{ formatNumber(activeDay.faq) }}</span></div>
          <div class="flex justify-between"><span>Bebas</span><span>{{ formatNumber(activeDay.bebas) }}</span></div>
        </div>
      </div>
    </div>

    <table class="sr-only">
      <caption>Jumlah pertanyaan per hari</caption>
      <thead><tr><th>Tanggal</th><th>Pilihan</th><th>Bebas</th></tr></thead>
      <tbody>
        <tr v-for="day in days" :key="day.tanggal"><td>{{ formatLongDay(day.tanggal) }}</td><td>{{ day.faq }}</td><td>{{ day.bebas }}</td></tr>
      </tbody>
    </table>
  </div>
</template>
