/**
 * Redirect halaman admin berdasarkan status login. Hanya untuk kenyamanan —
 * pengaman sebenarnya adalah `requireAdmin()` di setiap endpoint /api/admin/**.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (!to.path.startsWith('/admin')) return

  const { admin, load } = useAdmin()
  const current = admin.value ?? await load()

  if (to.path === '/admin/login') {
    if (current) return navigateTo('/admin')
    return
  }

  if (!current) return navigateTo('/admin/login')
})
