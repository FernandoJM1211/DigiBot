<script setup lang="ts">
/**
 * Logo robot DigiBot: SVG outline bergradien warna tema (brand-a → brand-b, gaya ikon "wired-gradient").
 * - `blink`: mata berkedip sesekali.
 * - Saat elemen induk ber-class `group` di-hover: kepala miring, antena memantul, mata berkedip cepat
 *   (lihat `.bot-head`, `.bot-antenna`, `.bot-eye` di main.css).
 */
withDefaults(defineProps<{ blink?: boolean }>(), { blink: false })

// ID gradien unik per instance (banyak avatar dalam satu halaman).
const gradientId = `bot-gradient-${useId()}`
</script>

<template>
  <svg
    viewBox="0 0 32 32"
    fill="none"
    :stroke="`url(#${gradientId})`"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
    :class="{ 'bot-blink': blink }"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="gradientId" x1="4" y1="3" x2="28" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0" style="stop-color: var(--color-brand-a)" />
        <stop offset="1" style="stop-color: var(--color-brand-b)" />
      </linearGradient>
    </defs>

    <g class="bot-head">
      <!-- Antena -->
      <g class="bot-antenna">
        <path d="M16 9.5V6" />
        <circle cx="16" cy="4.2" r="1.7" :fill="`url(#${gradientId})`" stroke="none" />
      </g>

      <!-- Kepala & telinga -->
      <rect x="6" y="9.5" width="20" height="15" rx="5.5" />
      <path d="M3.5 15.5v4M28.5 15.5v4" />

      <!-- Mata -->
      <ellipse class="bot-eye" cx="12" cy="16.5" rx="1.7" ry="2.1" :fill="`url(#${gradientId})`" stroke="none" />
      <ellipse class="bot-eye" cx="20" cy="16.5" rx="1.7" ry="2.1" :fill="`url(#${gradientId})`" stroke="none" />

      <!-- Senyum -->
      <path d="M13 21c1.9 1.3 4.1 1.3 6 0" />
    </g>
  </svg>
</template>
