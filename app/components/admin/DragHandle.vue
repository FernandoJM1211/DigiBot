<script setup lang="ts">
/** Ikon pegangan seret-lepas di kolom pertama tabel (docs/05, K-17). */
defineProps<{
  enabled: boolean
  /** Keterangan saat seret tidak bisa dipakai. */
  disabledHint: string
}>()
</script>

<template>
  <UIcon
    name="i-lucide-grip-vertical"
    class="size-5"
    :class="enabled ? 'cursor-grab text-slate-400 hover:text-slate-700 active:cursor-grabbing' : 'text-slate-200'"
    :title="enabled ? 'Seret untuk mengubah urutan' : disabledHint"
  />
</template>
