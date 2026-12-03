<script setup lang="ts">
/**
 * Pemberitahuan "DigiBot masih dikembangkan" (K-23). Muncul otomatis saat halaman chat dibuka;
 * setelah ditutup (cara apa pun) tidak muncul lagi selama 24 jam di perangkat yang sama.
 * Penanda disimpan di localStorage — tidak ada request ke server.
 */
const emit = defineEmits<{ feedback: [] }>()

const STORAGE_KEY = 'digibot:pemberitahuan'
const HIDE_FOR_MS = 24 * 60 * 60 * 1000

const open = ref(false)

onMounted(() => {
  try {
    const closedAt = Number(localStorage.getItem(STORAGE_KEY))
    if (!closedAt || Date.now() - closedAt > HIDE_FOR_MS || closedAt > Date.now()) open.value = true
  } catch {
    open.value = true
  }
})

watch(open, (value) => {
  if (value) return
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()))
  } catch {
    // Penyimpanan diblokir (mis. mode privat ketat): modal bisa muncul lagi; tidak masalah.
  }
})

function giveFeedback() {
  open.value = false
  emit('feedback')
}
</script>

<template>
  <!--
    :dismissible="false" → tidak tertutup karena klik di luar modal atau tombol Esc, supaya pesan tidak
    hilang tak sengaja. :close="false" → tanpa tombol ×. Tutup hanya lewat Baik atau Beri Masukan (K-25).
  -->
  <UModal
    v-model:open="open"
    :dismissible="false"
    :close="false"
    title="Pengembangan DigiBot"
    :ui="{ content: 'gb gb-strong border-2 ring-0 sm:max-w-md' }"
  >
    <template #body>
      <div class="flex flex-col items-center gap-4 text-center">
        <div class="gb gb-strong gb-spin flex size-16 items-center justify-center rounded-2xl border-2 text-3xl" aria-hidden="true">🚧</div>
        <div class="space-y-2 text-sm leading-6 text-slate-600">
          <p>
            Kami sedang mengembangkan <strong class="text-brand">DigiBot</strong> untuk mempermudah Anda mendapatkan informasi.
            Jawaban mungkin belum selalu tepat.
          </p>
          <p>Pendapat dan masukan Anda sangat membantu kami menyempurnakannya.</p>
        </div>
      </div>
    </template>
    <template #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-message-square-heart"
          class="gb gb-strong gb-soft justify-center text-slate-800 hover:brightness-95"
          :ui="{ leadingIcon: 'icon-brand' }"
          @click="giveFeedback"
        >
          Beri Masukan
        </UButton>
        <UButton class="bg-brand-ink justify-center text-white hover:brightness-110" @click="open = false">Baik</UButton>
      </div>
    </template>
  </UModal>
</template>
