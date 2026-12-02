<script setup lang="ts">
import { BOT_NAME } from '#shared/utils/app-info'

const { admin, logout } = useAdmin()
const route = useRoute()
const mobileOpen = ref(false)

// Panel admin ikut warna tema yang dipilih di perangkat ini (lihat useBrandTheme).
useHead({ script: [{ innerHTML: brandHeadScript, tagPosition: 'head' }] })
const { load: loadBrandTheme } = useBrandTheme()
onMounted(loadBrandTheme)

const menu = [
  { label: 'Statistik', icon: 'i-lucide-chart-column', to: '/admin', animation: 'group-hover:animate-pop' },
  { label: 'Kategori', icon: 'i-lucide-layout-grid', to: '/admin/kategori', animation: 'group-hover:animate-quarter' },
  { label: 'Pertanyaan', icon: 'i-lucide-message-circle-question', to: '/admin/pertanyaan', animation: 'group-hover:animate-hop-up' },
  { label: 'Pengetahuan AI', icon: 'i-lucide-book-open', to: '/admin/pengetahuan', animation: 'group-hover:animate-wiggle' },
  { label: 'Masukan', icon: 'i-lucide-message-square-heart', to: '/admin/masukan', animation: 'group-hover:animate-pop' },
]

// Badge jumlah masukan baru di menu "Masukan" (K-23).
const { jumlah: masukanBaru, refresh: refreshMasukanBaru } = useMasukanBaru()
onMounted(refreshMasukanBaru)

const isActive = (to: string) => (to === '/admin' ? route.path === '/admin' : route.path.startsWith(to))

watch(() => route.path, () => {
  mobileOpen.value = false
})
</script>

<template>
  <div class="page-bg min-h-dvh">
    <!-- Sidebar -->
    <aside
      class="fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-white transition-transform lg:translate-x-0"
      :class="mobileOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- Garis kanan bergradien -->
      <div class="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-brand-a/60 via-slate-100 to-brand-b/70" aria-hidden="true" />

      <div class="group relative flex items-center gap-3 px-5 py-4">
        <ChatBotAvatar size="lg" />
        <div>
          <p class="text-brand text-shimmer w-fit text-lg font-extrabold leading-tight">{{ BOT_NAME }}</p>
          <p class="text-xs text-slate-500">Panel Admin</p>
        </div>
        <div class="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-brand-a/50 via-slate-100 to-brand-b/60" aria-hidden="true" />
      </div>

      <nav class="flex-1 space-y-1.5 p-3">
        <NuxtLink
          v-for="item in menu"
          :key="item.to"
          :to="item.to"
          class="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition"
          :class="isActive(item.to)
            ? 'gb gb-strong gb-soft text-slate-900 shadow-sm shadow-brand-a/10'
            : 'border-[1.5px] border-transparent text-slate-600 hover:bg-brand-a/5 hover:text-slate-900'"
        >
          <UIcon :name="item.icon" class="size-5" :class="[isActive(item.to) ? 'icon-brand' : '', item.animation]" />
          {{ item.label }}
          <span
            v-if="item.to === '/admin/masukan' && masukanBaru > 0"
            class="bg-brand ms-auto min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold text-white"
            :aria-label="`${masukanBaru} masukan baru`"
          >{{ masukanBaru > 99 ? '99+' : masukanBaru }}</span>
        </NuxtLink>

        <div class="my-3 h-px bg-gradient-to-r from-brand-a/30 via-slate-100 to-brand-b/40" />

        <NuxtLink
          to="/"
          target="_blank"
          class="group flex items-center gap-3 rounded-xl border-[1.5px] border-transparent px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-brand-a/5 hover:text-slate-900"
        >
          <UIcon name="i-lucide-external-link" class="size-5 group-hover:animate-hop-up" />
          Buka Chatbot
        </NuxtLink>
      </nav>

      <div class="p-3">
        <div class="gb flex items-center gap-3 rounded-xl px-3 py-2">
          <UAvatar :alt="admin?.nama" size="sm" class="bg-brand-ink text-white" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-slate-900">{{ admin?.nama }}</p>
            <p class="truncate text-xs text-slate-500">@{{ admin?.username }}</p>
          </div>
          <UButton
            color="neutral"
            variant="ghost"
            square
            icon="i-lucide-log-out"
            class="group hover:bg-red-50 hover:text-red-600"
            :ui="{ leadingIcon: 'group-hover:animate-hop-up' }"
            aria-label="Keluar"
            title="Keluar"
            @click="logout"
          />
        </div>
      </div>
    </aside>

    <div v-if="mobileOpen" class="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-sm lg:hidden" @click="mobileOpen = false" />

    <!-- Konten -->
    <div class="lg:pl-72">
      <header class="sticky top-0 z-20 flex items-center gap-3 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <UButton color="neutral" variant="ghost" square icon="i-lucide-menu" aria-label="Buka menu" @click="mobileOpen = true" />
        <p class="text-brand w-fit font-extrabold">{{ BOT_NAME }} Admin</p>
        <div class="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-brand-a/50 via-slate-100 to-brand-b/60" aria-hidden="true" />
      </header>

      <main class="px-4 py-8 sm:px-6 lg:px-10">
        <slot />
      </main>
    </div>
  </div>
</template>
