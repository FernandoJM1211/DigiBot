<script setup lang="ts">
import { LIMITS } from '#shared/utils/limits'
import { MASUKAN_RATINGS } from '#shared/utils/status'

/** Form masukan peserta: penilaian emoji (opsional) + pesan (wajib). Tanpa nama/kontak (K-23). */
const open = defineModel<boolean>('open', { default: false })

const pesan = ref('')
const penilaian = ref('')
/** Jebakan bot — tidak terlihat dan tidak bisa difokus manusia. */
const website = ref('')
const sending = ref(false)
const sent = ref(false)
const errorMessage = ref('')

const canSubmit = computed(() => Boolean(pesan.value.trim()) && pesan.value.length <= LIMITS.masukanPesan && !sending.value)

watch(open, (value) => {
  if (value) {
    sent.value = false
    errorMessage.value = ''
  }
})

function toggleRating(value: string) {
  penilaian.value = penilaian.value === value ? '' : value
}

async function submit() {
  if (!canSubmit.value) return
  sending.value = true
  errorMessage.value = ''
  try {
    await $fetch('/api/chat/masukan', {
      method: 'POST',
      body: { pesan: pesan.value, penilaian: penilaian.value, website: website.value },
    })
    sent.value = true
    pesan.value = ''
    penilaian.value = ''
  } catch (caught) {
    errorMessage.value = apiErrorMessage(caught, 'Masukan gagal dikirim. Silakan coba lagi.')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" :dismissible="!sending" title="Beri Masukan" description="Pendapat Anda tentang DigiBot." :ui="{ content: 'gb gb-strong border-2 ring-0 sm:max-w-lg' }">
    <template #body>
      <!-- Sesudah terkirim -->
      <div v-if="sent" class="flex flex-col items-center gap-3 py-4 text-center">
        <div class="gb gb-strong flex size-16 items-center justify-center rounded-full border-2 text-3xl" aria-hidden="true">💌</div>
        <p class="font-semibold text-slate-900">Terima kasih!</p>
        <p class="text-sm text-slate-600">Masukan Anda sudah kami terima dan akan dibaca oleh tim kami.</p>
      </div>

      <form v-else id="masukan-form" class="relative space-y-5" @submit.prevent="submit">
        <div>
          <p id="masukan-penilaian" class="mb-2 text-sm font-medium text-slate-700">
            Bagaimana pengalaman Anda? <span class="font-normal text-slate-500">(opsional)</span>
          </p>
          <div class="grid grid-cols-4 gap-2" role="radiogroup" aria-labelledby="masukan-penilaian">
            <button
              v-for="rating in MASUKAN_RATINGS"
              :key="rating.value"
              type="button"
              role="radio"
              :aria-checked="penilaian === rating.value"
              class="flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 transition"
              :class="penilaian === rating.value
                ? 'gb gb-strong gb-soft shadow-sm shadow-brand-a/15'
                : 'border-[1.5px] border-slate-200 hover:border-slate-300 hover:bg-slate-50'"
              @click="toggleRating(rating.value)"
            >
              <span
                class="text-2xl transition"
                :class="penilaian === rating.value ? 'scale-125' : penilaian ? 'opacity-50 grayscale' : ''"
                aria-hidden="true"
              >{{ rating.emoji }}</span>
              <span class="text-xs font-medium" :class="penilaian === rating.value ? 'text-slate-900' : 'text-slate-600'">{{ rating.label }}</span>
            </button>
          </div>
        </div>

        <div>
          <label for="masukan-pesan" class="mb-1.5 block text-sm font-medium text-slate-700">Pesan *</label>
          <UTextarea
            id="masukan-pesan"
            v-model="pesan"
            :rows="5"
            :maxlength="LIMITS.masukanPesan"
            :ui="{ base: 'text-base sm:text-sm' }"
            placeholder="Tulis pendapat, saran, atau kendala Anda saat memakai DigiBot ..."
            class="w-full"
          />
          <div class="mt-1 flex items-start justify-between gap-3 text-xs text-slate-500">
            <p>
              <UIcon name="i-lucide-shield-alert" class="icon-brand mr-0.5 inline-block size-3.5 align-[-3px]" />
              Jangan menuliskan data pribadi.
            </p>
            <p class="shrink-0">{{ pesan.length }}/{{ LIMITS.masukanPesan }}</p>
          </div>
        </div>

        <!-- Jebakan bot -->
        <input
          v-model="website"
          type="text"
          name="website"
          tabindex="-1"
          autocomplete="off"
          aria-hidden="true"
          class="pointer-events-none absolute -left-[9999px] size-px opacity-0"
        >

        <UAlert v-if="errorMessage" color="error" variant="subtle" icon="i-lucide-circle-alert" :description="errorMessage" />
      </form>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <template v-if="sent">
          <UButton class="bg-brand-ink text-white hover:brightness-110" @click="open = false">Tutup</UButton>
        </template>
        <template v-else>
          <UButton color="neutral" variant="outline" :disabled="sending" @click="open = false">Batal</UButton>
          <UButton
            type="submit"
            form="masukan-form"
            icon="i-lucide-send-horizontal"
            class="bg-brand-ink text-white hover:brightness-110 disabled:brightness-100"
            :loading="sending"
            :disabled="!canSubmit"
          >
            Kirim
          </UButton>
        </template>
      </div>
    </template>
  </UModal>
</template>
