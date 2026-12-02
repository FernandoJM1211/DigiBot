<script setup lang="ts">
/**
 * Teks satu baris yang berjalan (marquee) hanya bila tidak muat di lebarnya, mis. tagline di
 * header pada ponsel. Bila muat, tampil diam seperti teks biasa. Berhenti saat disentuh/hover.
 * Pengguna yang memilih "kurangi animasi" mendapat teks terlipat biasa (tanpa gerak).
 */
const props = defineProps<{ text: string }>()

/** Jarak antar-ulangan teks (px) — samakan dengan kelas `pe-12`. */
const GAP = 48
/** Kecepatan jalan (px per detik). */
const SPEED = 30

const box = ref<HTMLElement>()
const first = ref<HTMLElement>()
const running = ref(false)
const duration = ref(10)

function measure() {
  if (!box.value || !first.value) return
  // getBoundingClientRect: scrollWidth elemen inline selalu 0.
  const textWidth = first.value.getBoundingClientRect().width - GAP
  running.value = textWidth > box.value.clientWidth + 1
  // ±20% durasi dipakai untuk jeda di awal (lihat keyframes), sisanya berjalan.
  duration.value = Math.max(6, (textWidth + GAP) / SPEED / 0.8)
}

let observer: ResizeObserver | undefined
onMounted(() => {
  measure()
  observer = new ResizeObserver(measure)
  if (box.value) observer.observe(box.value)
})
onBeforeUnmount(() => observer?.disconnect())
watch(() => props.text, () => nextTick(measure))
</script>

<template>
  <div ref="box" class="marquee overflow-hidden whitespace-nowrap" :class="running ? 'marquee-on' : 'text-ellipsis'" :title="text">
    <div class="marquee-track" :class="running ? 'inline-flex' : 'inline'" :style="{ '--marquee-duration': `${duration}s` }">
      <span ref="first" class="pe-12">{{ text }}</span>
      <span v-if="running" class="marquee-copy pe-12" aria-hidden="true">{{ text }}</span>
    </div>
  </div>
</template>

<style scoped>
.marquee-on {
  mask-image: linear-gradient(to right, transparent, black 6px, black calc(100% - 14px), transparent);
}

.marquee-on .marquee-track {
  animation: marquee var(--marquee-duration) linear infinite;
}

.marquee-on:hover .marquee-track,
.marquee-on:active .marquee-track {
  animation-play-state: paused;
}

/* Diam sebentar di awal, lalu bergeser sejauh satu salinan teks → sambungan mulus. */
@keyframes marquee {
  0%, 20% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

@media (prefers-reduced-motion: reduce) {
  .marquee-on {
    white-space: normal;
    mask-image: none;
  }

  .marquee-on .marquee-track {
    display: block;
    animation: none;
  }

  .marquee-copy {
    display: none;
  }
}
</style>
