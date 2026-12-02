<template>
  <div class="flex items-end gap-2" role="status" aria-label="DigiBot sedang mengetik">
    <ChatBotAvatar />
    <div class="gb flex items-center gap-1 rounded-2xl rounded-bl-md px-4 py-3.5 shadow-sm">
      <span class="size-2 animate-bounce rounded-full bg-brand-a [animation-delay:-0.3s]" />
      <span class="size-2 animate-bounce rounded-full bg-[color-mix(in_oklab,var(--color-brand-a),var(--color-brand-b))] [animation-delay:-0.15s]" />
      <span class="size-2 animate-bounce rounded-full bg-brand-b" />
    </div>
  </div>
</template>
