<script setup lang="ts">
import { BOT_NAME, ORG_NAME } from '#shared/utils/app-info'

useHead({
  title: 'Masuk Admin',
  script: [{ innerHTML: brandHeadScript, tagPosition: 'head' }],
})
const { load: loadBrandTheme } = useBrandTheme()
onMounted(loadBrandTheme)

const { load } = useAdmin()
const toast = useToast()

const form = reactive({ username: '', password: '' })
const submitting = ref(false)
const showPassword = ref(false)
const errorMessage = ref('')

async function submit() {
  errorMessage.value = ''

  if (!form.username.trim() || !form.password) {
    errorMessage.value = 'Username dan kata sandi wajib diisi.'
    return
  }

  submitting.value = true
  try {
    await $fetch('/api/admin/login', { method: 'POST', body: { username: form.username.trim(), password: form.password } })
    await load()
    toast.add({ title: 'Berhasil masuk', color: 'success', icon: 'i-lucide-circle-check' })
    await navigateTo('/admin')
  } catch (error) {
    errorMessage.value = apiErrorMessage(error)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page-bg relative flex min-h-dvh items-center justify-center overflow-hidden px-4">
    <div class="pointer-events-none absolute -left-24 -top-24 size-64 rounded-full bg-brand-a/15 blur-3xl" aria-hidden="true" />
    <div class="pointer-events-none absolute -bottom-28 -right-20 size-72 rounded-full bg-brand-b/20 blur-3xl" aria-hidden="true" />

    <div class="gb gb-strong gb-spin relative w-full max-w-md rounded-3xl border-2 p-6 shadow-2xl shadow-brand-a/10 sm:p-8">
      <div class="group mb-7 flex cursor-default flex-col items-center text-center">
        <ChatBotAvatar size="lg" online />
        <h1 class="text-brand text-shimmer mt-4 w-fit text-2xl font-extrabold tracking-tight transition-[letter-spacing] duration-300 group-hover:tracking-wide">
          Admin {{ BOT_NAME }}
        </h1>
        <p class="mt-1 text-sm text-slate-600">{{ ORG_NAME }}</p>
      </div>

      <form class="space-y-4" @submit.prevent="submit">
        <div>
          <label for="username" class="mb-1.5 block text-sm font-medium text-slate-700">Username</label>
          <div class="gb gb-spin-hover rounded-xl transition focus-within:[--gb-from:var(--color-brand-a)] focus-within:[--gb-to:var(--color-brand-b)]">
            <UInput id="username" v-model="form.username" variant="none" autocomplete="username" autocapitalize="none" size="lg" class="w-full" icon="i-lucide-user-round" :ui="{ leadingIcon: 'icon-brand' }" />
          </div>
        </div>
        <div>
          <label for="password" class="mb-1.5 block text-sm font-medium text-slate-700">Kata Sandi</label>
          <div class="gb gb-spin-hover rounded-xl transition focus-within:[--gb-from:var(--color-brand-a)] focus-within:[--gb-to:var(--color-brand-b)]">
            <UInput
              id="password"
              v-model="form.password"
              variant="none"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              size="lg"
              class="w-full"
              icon="i-lucide-key-round"
              :ui="{ leadingIcon: 'icon-brand', trailing: 'pe-1' }"
            >
              <template #trailing>
                <UButton
                  color="neutral"
                  variant="link"
                  size="sm"
                  :icon="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                  :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  :title="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  :aria-pressed="showPassword"
                  aria-controls="password"
                  class="text-slate-400 hover:text-slate-700"
                  @click="showPassword = !showPassword"
                />
              </template>
            </UInput>
          </div>
        </div>

        <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>

        <UButton
          type="submit"
          size="lg"
          block
          class="mt-2"
          :loading="submitting"
          :disabled="submitting"
        >
          Masuk
        </UButton>
      </form>
    </div>
  </div>
</template>
