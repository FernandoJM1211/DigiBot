<script setup lang="ts">
/** Konfirmasi hapus (data disembunyikan dengan status DELETED, tidak dihapus fisik). */
defineProps<{ title: string, summary: string }>()
const emit = defineEmits<{ confirm: [] }>()

const open = defineModel<boolean>('open', { default: false })
const processing = defineModel<boolean>('processing', { default: false })
</script>

<template>
  <UModal v-model:open="open" :dismissible="!processing" :title="title" description="Data akan disembunyikan dari chatbot dan panel admin.">
    <template #body>
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-medium text-slate-800">
        {{ summary }}
      </div>
    </template>
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="outline" :disabled="processing" @click="open = false">Batal</UButton>
        <UButton color="error" icon="i-lucide-trash-2" :loading="processing" :disabled="processing" @click="emit('confirm')">Hapus</UButton>
      </div>
    </template>
  </UModal>
</template>
