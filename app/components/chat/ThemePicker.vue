<script setup lang="ts">
import { BRAND_PALETTE, BRAND_PRESETS, type BrandColors } from '~/utils/brand-colors'

/**
 * Pemilih warna tema (2 warna gradien) halaman chat.
 * `variant`: `floating` (tombol bulat di pojok kanan bawah, layar ≥ sm) atau `header` (tombol ikon di header, ponsel).
 */
defineProps<{ variant: 'floating' | 'header' }>()

const { colors, set, reset, isDefault } = useBrandTheme()

/** Warna yang sedang diubah lewat grid palet. */
const target = ref<keyof BrandColors>('a')

const targets: { key: keyof BrandColors, label: string }[] = [
  { key: 'a', label: 'Warna 1' },
  { key: 'b', label: 'Warna 2' },
]

function pick(hex: string) {
  set({ ...colors.value, [target.value]: hex })
}

const isPreset = (preset: BrandColors) => preset.a === colors.value.a && preset.b === colors.value.b
const gradient = (value: BrandColors) => `linear-gradient(135deg, ${value.a}, ${value.b})`
</script>

<template>
  <UPopover :content="{ side: variant === 'floating' ? 'top' : 'bottom', align: 'end', sideOffset: 10 }">
    <!-- Tombol pemicu -->
    <button
      v-if="variant === 'floating'"
      type="button"
      class="gb gb-strong gb-spin group flex size-12 items-center justify-center rounded-full border-2 shadow-lg shadow-brand-a/20 transition hover:scale-110"
      aria-label="Ubah warna tema"
      title="Ubah warna tema"
    >
      <UIcon name="i-lucide-palette" class="icon-brand size-6 group-hover:animate-wiggle" />
    </button>
    <UButton
      v-else
      color="neutral"
      variant="ghost"
      square
      icon="i-lucide-palette"
      class="group hover:bg-brand-a/10"
      :ui="{ leadingIcon: 'icon-brand size-5 group-hover:animate-wiggle' }"
      aria-label="Ubah warna tema"
      title="Ubah warna tema"
    />

    <template #content>
      <div class="w-[19.5rem] space-y-4 p-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <p class="text-sm font-semibold text-slate-900">Warna Tema</p>
            <p class="text-xs text-slate-500">Tersimpan di perangkat ini.</p>
          </div>
          <UButton
            v-if="!isDefault"
            color="neutral"
            variant="outline"
            size="xs"
            icon="i-lucide-rotate-ccw"
            @click="reset"
          >
            Bawaan
          </UButton>
        </div>

        <!-- Pratinjau -->
        <div class="h-2.5 rounded-full" :style="{ backgroundImage: gradient(colors) }" />

        <!-- Paduan siap pakai -->
        <div>
          <p class="mb-2 text-xs font-medium text-slate-600">Paduan siap pakai</p>
          <div class="grid grid-cols-8 gap-1.5">
            <button
              v-for="preset in BRAND_PRESETS"
              :key="preset.name"
              type="button"
              class="size-7 rounded-full ring-offset-2 transition hover:scale-110"
              :class="isPreset(preset.colors) ? 'ring-2 ring-slate-800' : 'ring-1 ring-slate-200'"
              :style="{ backgroundImage: gradient(preset.colors) }"
              :aria-label="`Paduan ${preset.name}`"
              :title="preset.name"
              @click="set(preset.colors)"
            />
          </div>
        </div>

        <!-- Pilih warna 1 / warna 2 -->
        <div>
          <div class="mb-2 grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              v-for="item in targets"
              :key="item.key"
              type="button"
              class="flex items-center justify-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium transition"
              :class="target === item.key ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900'"
              @click="target = item.key"
            >
              <span class="size-3.5 rounded-full ring-1 ring-black/10" :style="{ backgroundColor: colors[item.key] }" />
              {{ item.label }}
            </button>
          </div>

          <div class="overflow-hidden rounded-xl ring-1 ring-slate-200">
            <div v-for="(row, rowIndex) in BRAND_PALETTE" :key="rowIndex" class="flex">
              <button
                v-for="hex in row"
                :key="hex"
                type="button"
                class="relative aspect-square flex-1 transition hover:z-10 hover:scale-125 hover:rounded-sm hover:shadow-md"
                :style="{ backgroundColor: hex }"
                :aria-label="`Pilih ${hex}`"
                :title="hex"
                @click="pick(hex)"
              >
                <UIcon
                  v-if="colors[target] === hex"
                  name="i-lucide-check"
                  class="absolute inset-0 m-auto size-3 text-white drop-shadow"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </UPopover>
</template>
