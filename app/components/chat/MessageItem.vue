<script setup lang="ts">
import type { ChatMessage, ChatOption } from '~/composables/useChat'
import { FEEDBACK, type Feedback } from '#shared/utils/status'
import { whatsappLink } from '#shared/utils/app-info'

const props = defineProps<{
  message: ChatMessage
  /** Hanya pesan terakhir yang pilihannya bisa diklik. */
  interactive: boolean
}>()

const emit = defineEmits<{
  select: [option: ChatOption]
  feedback: [message: ChatMessage, value: Feedback]
}>()

const html = computed(() => formatMessage(props.message.text))

const categories = computed(() => props.message.options?.filter((option) => option.kind === 'kategori') ?? [])
const questions = computed(() => props.message.options?.filter((option) => option.kind === 'pertanyaan') ?? [])
const actions = computed(() => props.message.options?.filter((option) => option.kind === 'aksi') ?? [])

const time = computed(() => new Intl.DateTimeFormat('id-ID', { timeStyle: 'short' }).format(props.message.createdAt))

/** Animasi ikon tombol aksi saat hover. */
const ACTION_ICON_ANIMATION: Record<string, string> = {
  sesuai: 'group-enabled:group-hover:animate-pop',
  'tanya-ai': 'group-enabled:group-hover:animate-twinkle',
  menu: 'group-enabled:group-hover:animate-quarter',
  kategori: 'group-enabled:group-hover:animate-wiggle',
}

/** Hover: garis gradien menjadi pekat dan berputar. */
const HOVER_BORDER = 'gb-spin-hover enabled:hover:[--gb-from:var(--color-brand-a)] enabled:hover:[--gb-to:var(--color-brand-b)]'
</script>

<template>
  <!-- Pesan peserta -->
  <div v-if="message.from === 'user'" class="animate-msg-in flex justify-end">
    <div class="max-w-[85%] sm:max-w-[min(75%,36rem)]">
      <div class="gb bubble-user whitespace-pre-line break-words rounded-2xl rounded-br-md px-3.5 py-2 text-sm sm:px-4 sm:py-2.5 leading-6 text-slate-800 shadow-sm shadow-brand-a/10">
        {{ message.text }}
      </div>
      <p class="mt-1 text-right text-[11px] text-slate-500">{{ time }}</p>
    </div>
  </div>

  <!-- Pesan bot -->
  <div v-else class="animate-msg-in flex items-start gap-2">
    <!-- Ponsel: tanpa avatar agar bubble memakai lebar penuh (K-26). -->
    <ChatBotAvatar class="mt-0.5 hidden sm:block" />

    <div class="min-w-0 flex-1 space-y-2.5 sm:space-y-3">
      <div class="gb w-fit max-w-full rounded-2xl rounded-tl-md px-3.5 py-2.5 shadow-sm sm:px-4 sm:py-3 sm:max-w-[min(85%,42rem)]">
        <!-- Aman: formatMessage meng-escape seluruh teks sebelum menambahkan tag yang diizinkan. -->
        <div class="chat-content break-words text-sm leading-6 text-slate-700" v-html="html" />

        <UButton
          v-if="message.waText"
          :to="whatsappLink(message.waText)"
          target="_blank"
          size="sm"
          icon="i-lucide-message-circle"
          :ui="{ leadingIcon: 'group-hover:animate-ring' }"
          class="group mt-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:from-emerald-600 hover:to-teal-600"
        >
          Hubungi via WhatsApp
        </UButton>

        <!-- Penilaian jawaban -->
        <div v-if="message.answer" class="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
          <template v-if="message.answer.feedback">
            <UIcon name="i-lucide-heart-handshake" class="icon-brand size-4" />
            <span>Terima kasih atas penilaian Anda!</span>
          </template>
          <template v-else>
            <span>Apakah jawaban ini membantu?</span>
            <div class="flex gap-1">
              <UButton
                color="neutral"
                variant="ghost"
                size="xs"
                square
                icon="i-lucide-thumbs-up"
                aria-label="Membantu"
                title="Membantu"
                class="group hover:bg-brand-a/10 hover:text-brand-a-ink"
                :ui="{ leadingIcon: 'group-enabled:group-hover:animate-hop-up' }"
                :disabled="message.answer.sending"
                @click="emit('feedback', message, FEEDBACK.SUKA)"
              />
              <UButton
                color="neutral"
                variant="ghost"
                size="xs"
                square
                icon="i-lucide-thumbs-down"
                aria-label="Tidak membantu"
                title="Tidak membantu"
                class="group hover:bg-brand-b/15 hover:text-brand-b-ink"
                :ui="{ leadingIcon: 'group-enabled:group-hover:animate-hop-down' }"
                :disabled="message.answer.sending"
                @click="emit('feedback', message, FEEDBACK.TIDAK)"
              />
            </div>
          </template>
        </div>
      </div>

      <!-- Card kategori -->
      <div v-if="categories.length" class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        <button
          v-for="option in categories"
          :key="option.id"
          type="button"
          :disabled="!interactive"
          :title="option.description || option.label"
          class="gb group flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5 text-left shadow-sm transition enabled:hover:-translate-y-0.5 enabled:hover:shadow-md enabled:hover:shadow-brand-a/15 disabled:cursor-default disabled:opacity-60"
          :class="HOVER_BORDER"
          @click="emit('select', option)"
        >
          <div class="gb gb-soft flex size-7 shrink-0 items-center justify-center rounded-lg">
            <UIcon :name="option.icon" class="icon-brand size-4 group-enabled:group-hover:animate-wiggle" />
          </div>
          <p class="min-w-0 truncate text-sm font-semibold text-slate-900">{{ option.label }}</p>
        </button>
      </div>

      <!-- Card pertanyaan -->
      <div v-if="questions.length" class="space-y-2 sm:max-w-[min(85%,42rem)]">
        <button
          v-for="option in questions"
          :key="option.id"
          type="button"
          :disabled="!interactive"
          class="gb group flex w-full items-start gap-2.5 rounded-2xl px-3 py-2 text-left text-sm sm:px-3.5 sm:py-2.5 text-slate-700 shadow-sm transition enabled:hover:translate-x-1 enabled:hover:text-slate-900 enabled:hover:shadow-md enabled:hover:shadow-brand-a/15 disabled:cursor-default disabled:opacity-60"
          :class="HOVER_BORDER"
          @click="emit('select', option)"
        >
          <UIcon name="i-lucide-message-circle-question" class="icon-brand mt-0.5 size-4 shrink-0 group-enabled:group-hover:animate-hop-up" />
          <span>{{ option.label }}</span>
        </button>
      </div>

      <!-- Tombol aksi: garis gradien; saat hover terisi pastel, garis berputar, ikon beranimasi -->
      <div v-if="actions.length" class="flex flex-wrap gap-2">
        <button
          v-for="option in actions"
          :key="option.label"
          type="button"
          :disabled="!interactive"
          class="gb gb-strong gb-spin-hover group inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium shadow-sm transition enabled:hover:shadow-md disabled:cursor-default disabled:opacity-60"
          :class="option.action === 'sesuai'
            ? '[--gb-from:var(--color-emerald-400)] [--gb-to:var(--color-brand-b)] enabled:hover:[--gb-fill:linear-gradient(135deg,var(--color-emerald-50),var(--color-cyan-50))] enabled:hover:shadow-emerald-500/15'
            : 'enabled:hover:[--gb-fill:linear-gradient(135deg,color-mix(in_oklab,var(--color-brand-a)_12%,white),color-mix(in_oklab,var(--color-brand-b)_14%,white))] enabled:hover:shadow-brand-a/15'"
          @click="emit('select', option)"
        >
          <UIcon
            :name="option.icon"
            class="size-4"
            :class="[option.action === 'sesuai' ? 'text-emerald-600' : 'icon-brand', ACTION_ICON_ANIMATION[option.action]]"
          />
          <span
            :class="option.action === 'sesuai' ? 'text-emerald-700' : 'text-brand'"
          >{{ option.label }}</span>
        </button>
      </div>

      <p class="text-[11px] text-slate-500">{{ time }}</p>
    </div>
  </div>
</template>
