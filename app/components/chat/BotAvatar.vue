<script setup lang="ts">
/**
 * Avatar DigiBot: kotak bergaris gradien + logo robot (BotLogo).
 * `size`: sm (di samping bubble) atau lg (header; garis berputar, melayang, mata berkedip).
 * Animasi hover (kepala miring) aktif bila salah satu induknya ber-class `group`.
 */
withDefaults(defineProps<{ size?: 'sm' | 'lg', online?: boolean }>(), { size: 'sm', online: false })
</script>

<template>
  <div class="group relative shrink-0">
    <div
      class="gb gb-soft flex items-center justify-center"
      :class="size === 'lg' ? 'gb-strong gb-spin float-soft size-10 rounded-xl border-2 sm:size-12 sm:rounded-2xl' : 'size-8 rounded-xl'"
    >
      <ChatBotLogo :blink="size === 'lg'" :class="size === 'lg' ? 'size-7 sm:size-8' : 'size-5'" />
    </div>
    <span
      v-if="online"
      class="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-white bg-gradient-to-br from-emerald-400 to-emerald-500"
      aria-hidden="true"
    >
      <span class="absolute inset-0 animate-ping rounded-full bg-emerald-400/60" />
    </span>
  </div>
</template>
