<script setup lang="ts">
/** Tiga state halaman data (docs/05): loading, error, kosong. Konten tampil lewat slot default. */
defineProps<{
  pending: boolean
  error: string
  empty: boolean
  emptyTitle: string
  emptyDescription?: string
  emptyIcon?: string
}>()

defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="pending" class="flex items-center justify-center gap-2 py-16 text-sm text-slate-600">
    <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin" />
    Memuat data ...
  </div>

  <div v-else-if="error" class="flex flex-col items-center py-14 text-center">
    <UIcon name="i-lucide-circle-alert" class="size-10 text-red-500" />
    <p class="mt-3 text-sm text-slate-600">{{ error }}</p>
    <UButton class="mt-4" color="neutral" variant="outline" size="sm" icon="i-lucide-refresh-cw" @click="$emit('retry')">
      Muat Ulang
    </UButton>
  </div>

  <div v-else-if="empty" class="flex flex-col items-center py-14 text-center">
    <UIcon :name="emptyIcon ?? 'i-lucide-inbox'" class="size-12 text-slate-400" />
    <h3 class="mt-3 font-semibold text-slate-900">{{ emptyTitle }}</h3>
    <p v-if="emptyDescription" class="mt-1 max-w-sm text-sm text-slate-600">{{ emptyDescription }}</p>
    <div v-if="$slots.action" class="mt-4"><slot name="action" /></div>
  </div>

  <slot v-else />
</template>
