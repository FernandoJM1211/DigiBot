<script setup lang="ts">
defineProps<{ eyebrow: string, title: string, description?: string }>()
</script>

<template>
  <section class="flex flex-wrap items-start justify-between gap-4">
    <div class="min-w-0">
      <p class="text-sm font-medium text-brand-a-ink">{{ eyebrow }}</p>
      <h1 class="text-brand text-shimmer mt-2 w-fit text-2xl font-extrabold tracking-tight sm:text-3xl">{{ title }}</h1>
      <p v-if="description" class="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="flex shrink-0 items-center gap-3">
      <slot />
    </div>
  </section>
</template>
