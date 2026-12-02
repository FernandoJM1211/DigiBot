/** Pesan error dari server (`createError({ statusMessage })`) atau pesan cadangan. */
export function apiErrorMessage(error: unknown, fallback = 'Terjadi kesalahan. Silakan coba lagi.'): string {
  const value = error as { data?: { statusMessage?: string, message?: string }, statusMessage?: string } | null
  return value?.data?.statusMessage || value?.statusMessage || fallback
}

export function apiErrorStatus(error: unknown): number {
  const value = error as { statusCode?: number, status?: number, response?: { status?: number } } | null
  return Number(value?.statusCode ?? value?.status ?? value?.response?.status ?? 0)
}
