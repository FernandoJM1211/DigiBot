export type AdminUser = { nama: string, username: string }

/** Admin yang sedang login (null = belum dicek / belum login). */
export function useAdmin() {
  const admin = useState<AdminUser | null>('admin-user', () => null)

  async function load(): Promise<AdminUser | null> {
    try {
      const response = await $fetch<{ data: AdminUser }>('/api/admin/me')
      admin.value = response.data
    } catch {
      admin.value = null
    }
    return admin.value
  }

  async function logout() {
    await $fetch('/api/admin/logout', { method: 'POST' }).catch(() => null)
    admin.value = null
    await navigateTo('/admin/login')
  }

  return { admin, load, logout }
}

/**
 * Panggilan API admin: bila sesi berakhir (401), arahkan ke halaman login.
 */
export async function adminFetch<T>(url: string, options: Parameters<typeof $fetch>[1] = {}): Promise<T> {
  try {
    return await $fetch<T>(url, options as never)
  } catch (error) {
    if (apiErrorStatus(error) === 401) {
      useAdmin().admin.value = null
      await navigateTo('/admin/login')
    }
    throw error
  }
}
