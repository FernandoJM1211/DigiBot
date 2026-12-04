<script setup lang="ts">
import { BOT_NAME, BOT_TAGLINE, WHATSAPP_DISPLAY, whatsappLink } from '#shared/utils/app-info'
import { LIMITS } from '#shared/utils/limits'
import type { ChatMenuCategory } from '#shared/types/chat'

useHead({
  title: 'Tanya DigiBot',
  // Halaman chat selalu pas satu layar; yang di-scroll hanya area pesan.
  htmlAttrs: { class: 'h-full overflow-hidden' },
  bodyAttrs: { class: 'h-full overflow-hidden' },
  // Pasang warna tema tersimpan sebelum halaman tampil (lihat useBrandTheme).
  // + Vercel Web Analytics & Speed Insights khusus halaman chat peserta (K-28).
  script: [{ innerHTML: brandHeadScript, tagPosition: 'head' }, ...vercelInsightScripts],
})

const { load: loadBrandTheme } = useBrandTheme()
onMounted(loadBrandTheme)

const { data: menuResponse, error: menuError, refresh: refreshMenu } = await useFetch<{ data: ChatMenuCategory[] }>('/api/chat/menu')
const menu = computed(() => menuResponse.value?.data ?? [])

const { messages, busy, selectOption, askFree, sendFeedback, restart } = useChat(menu)

const draft = ref('')
const scroller = ref<HTMLElement | null>(null)
const inputRef = ref<{ textareaRef?: HTMLTextAreaElement } | null>(null)
const confirmRestart = ref(false)
/** Form masukan peserta (K-23). */
const feedbackOpen = ref(false)

const lastMessageId = computed(() => messages.value.at(-1)?.id)
const remaining = computed(() => LIMITS.pertanyaanBebas - draft.value.length)

function scrollToBottom() {
  nextTick(() => {
    scroller.value?.scrollTo({ top: scroller.value.scrollHeight, behavior: 'smooth' })
  })
}

watch(() => [messages.value.length, busy.value], scrollToBottom)

/**
 * Setelah bot selesai menjawab, kursor kembali ke kolom ketik (agar bisa langsung bertanya lagi).
 * Hanya di perangkat bermouse — di ponsel fokus otomatis memunculkan keyboard.
 */
watch(busy, (value) => {
  if (!value && window.matchMedia('(pointer: fine)').matches) {
    nextTick(() => inputRef.value?.textareaRef?.focus({ preventScroll: true }))
  }
})

function submit() {
  const text = draft.value.trim()
  if (!text || busy.value || text.length > LIMITS.pertanyaanBebas) return
  draft.value = ''
  askFree(text)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    submit()
  }
}

async function doRestart() {
  confirmRestart.value = false
  await refreshMenu()
  restart()
}
</script>

<template>
  <!-- Latar: dominan putih, warna hanya di sudut (±50% lebih sedikit dari versi sebelumnya) -->
  <div class="page-bg relative h-dvh overflow-hidden">
    <!-- Hiasan latar -->
    <div class="pointer-events-none absolute -left-24 -top-24 size-64 rounded-full bg-brand-a/15 blur-3xl" aria-hidden="true" />
    <div class="pointer-events-none absolute -bottom-28 -right-20 size-72 rounded-full bg-brand-b/20 blur-3xl" aria-hidden="true" />

    <main class="relative mx-auto flex h-dvh w-full max-w-3xl flex-col lg:w-3/4 lg:max-w-none p-2 sm:px-4 sm:py-6">
      <!-- Kotak chat: garis tepi gradien tipis yang berputar pelan -->
      <div class="gb gb-strong gb-spin flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-2 shadow-2xl shadow-brand-a/10 sm:rounded-3xl">
        <!-- Header -->
        <!-- Ponsel: jarak lebih rapat (K-24); ukuran teks tetap. -->
        <header class="relative flex items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3.5">
          <!-- Hover avatar atau nama: robot miring & berkedip, kilau nama lebih cepat -->
          <div class="group flex min-w-0 flex-1 cursor-default items-center gap-2.5 sm:gap-3">
            <ChatBotAvatar size="lg" online />
            <div class="min-w-0 flex-1">
              <h1 class="text-brand text-shimmer w-fit text-lg font-extrabold sm:text-xl leading-tight transition-[letter-spacing] duration-300 group-hover:tracking-wide">{{ BOT_NAME }}</h1>
              <ChatMarqueeText :text="BOT_TAGLINE" class="text-xs text-slate-500" />
            </div>
          </div>
          <div class="sm:hidden"><ChatThemePicker variant="header" /></div>
          <UButton
            color="neutral"
            variant="ghost"
            square
            icon="i-lucide-rotate-ccw"
            class="group hover:bg-brand-a/10"
            :ui="{ leadingIcon: 'icon-brand size-5 group-hover:animate-spin-once' }"
            aria-label="Mulai ulang percakapan"
            title="Mulai ulang percakapan"
            @click="confirmRestart = true"
          />
          <div class="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-brand-a/50 via-slate-100 to-brand-b/60" aria-hidden="true" />
        </header>

        <!-- Pesan -->
        <div ref="scroller" class="min-h-0 flex-1 overflow-y-auto bg-gradient-to-br from-brand-a/[0.04] via-white to-brand-b/[0.05] px-2.5 py-4 sm:px-5 sm:py-5" aria-live="polite">
          <ClientOnly>
            <div class="space-y-4 sm:space-y-5">
              <UAlert
                v-if="menuError"
                color="warning"
                variant="subtle"
                icon="i-lucide-circle-alert"
                title="Kategori pertanyaan belum dapat dimuat"
                description="Anda tetap dapat mengetik pertanyaan, atau muat ulang halaman beberapa saat lagi."
              />

              <ChatMessageItem
                v-for="message in messages"
                :key="message.id"
                :message="message"
                :interactive="message.id === lastMessageId && !busy"
                @select="selectOption"
                @feedback="sendFeedback"
              />

              <ChatTypingBubble v-if="busy" />
            </div>

            <template #fallback>
              <div class="flex h-full items-center justify-center gap-2 text-sm text-slate-500">
                <UIcon name="i-lucide-loader-circle" class="icon-brand size-5 animate-spin" />
                Memuat percakapan ...
              </div>
            </template>
          </ClientOnly>
        </div>

        <!-- Input pertanyaan -->
        <footer class="relative px-2.5 py-2.5 sm:px-5 sm:py-3">
          <div class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-brand-a/50 via-slate-100 to-brand-b/60" aria-hidden="true" />
          <form class="flex items-end gap-2" @submit.prevent="submit">
            <!-- Kolom ketik bergaris gradien; lebih pekat saat aktif -->
            <div class="gb flex-1 rounded-2xl transition gb-spin-hover focus-within:[--gb-from:var(--color-brand-a)] focus-within:[--gb-to:var(--color-brand-b)] focus-within:shadow-md focus-within:shadow-brand-a/10">
              <UTextarea
                ref="inputRef"
                v-model="draft"
                :rows="1"
                :maxrows="4"
                autoresize
                size="lg"
                variant="none"
                :ui="{ base: 'text-base sm:text-sm' }"
                :maxlength="LIMITS.pertanyaanBebas"
                placeholder="Ketik pertanyaan Anda ..."
                aria-label="Pertanyaan"
                class="w-full"
                @keydown="onKeydown"
              />
            </div>
            <UButton
              type="submit"
              size="lg"
              square
              icon="i-lucide-send-horizontal"
              class="bg-brand gb-spin group rounded-2xl p-3 text-white shadow-md shadow-brand-a/30 transition hover:scale-105 hover:shadow-lg disabled:scale-100 disabled:shadow-none"
              :ui="{ leadingIcon: 'group-enabled:group-hover:animate-fly' }"
              aria-label="Kirim"
              :disabled="!draft.trim() || busy"
              :loading="busy"
            />
          </form>
          <div class="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] leading-4 text-slate-500">
            <p>
              <UIcon name="i-lucide-shield-alert" class="icon-brand mr-0.5 inline-block size-3.5 align-[-3px]" />
              <span class="sm:hidden">Jangan tulis data pribadi. Jawaban AI bisa kurang tepat.</span>
              <span class="hidden sm:inline">Jangan menuliskan data pribadi. Jawaban bebas dibuat AI dan bisa kurang tepat.</span>
            </p>
            <p v-if="remaining <= 100" :class="remaining <= 20 ? 'text-red-600' : ''">Sisa {{ remaining }} karakter</p>
            <p v-else class="flex flex-wrap items-center gap-x-2">
              <!-- Tombol kecil berlatar agar mudah terlihat (K-23). -->
              <button
                type="button"
                class="gb gb-strong gb-soft group inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-slate-800 shadow-sm shadow-brand-a/10 transition hover:-translate-y-px hover:shadow-md"
                @click="feedbackOpen = true"
              >
                <UIcon name="i-lucide-message-square-heart" class="icon-brand size-3.5 group-hover:animate-wiggle" />
                Beri masukan
              </button>
              <span class="text-slate-300" aria-hidden="true">|</span>
              <a :href="whatsappLink()" target="_blank" rel="noopener noreferrer" class="text-brand font-semibold hover:underline">
                WA Admin {{ WHATSAPP_DISPLAY }}
              </a>
            </p>
          </div>
        </footer>
      </div>
    </main>

    <!-- Tombol warna tema (layar ≥ sm; di ponsel ada di header) -->
    <div class="fixed bottom-6 right-6 z-30 hidden sm:block">
      <ChatThemePicker variant="floating" />
    </div>

    <!-- Pemberitahuan tahap pengembangan + form masukan (K-23) -->
    <ChatNoticeModal @feedback="feedbackOpen = true" />
    <ChatFeedbackModal v-model:open="feedbackOpen" />

    <!-- Konfirmasi mulai ulang -->
    <UModal v-model:open="confirmRestart" title="Mulai ulang percakapan?" description="Riwayat percakapan di perangkat ini akan dihapus.">
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" @click="confirmRestart = false">Batal</UButton>
          <UButton icon="i-lucide-rotate-ccw" class="bg-brand text-white hover:brightness-110" @click="doRestart">Mulai Ulang</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
