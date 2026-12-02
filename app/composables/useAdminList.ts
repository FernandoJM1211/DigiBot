import type { ContentStatus } from '#shared/utils/status'

/**
 * Daftar data admin (kategori/pertanyaan/pengetahuan) + aksi ubah status.
 *
 *   const { items, pending, error, reload, setStatus } = useAdminList<Row>('/api/admin/kategori', 'Kategori')
 */
export function useAdminList<T>(url: string, label: string) {
  const toast = useToast()
  const items = ref<T[]>([]) as Ref<T[]>
  const pending = ref(true)
  const error = ref('')

  async function reload() {
    pending.value = true
    error.value = ''
    try {
      const response = await adminFetch<{ data: T[] }>(url)
      items.value = response.data
    } catch (caught) {
      error.value = apiErrorMessage(caught, `${label} gagal dimuat.`)
    } finally {
      pending.value = false
    }
  }

  async function setStatus(id: string, status: ContentStatus) {
    const messages: Record<ContentStatus, string> = {
      ACTIVE: `${label} diaktifkan`,
      INACTIVE: `${label} dinonaktifkan`,
      DELETED: `${label} dihapus`,
    }

    try {
      await adminFetch(`${url}/${id}`, { method: 'PATCH', body: { status } })
      toast.add({ title: messages[status], color: 'success', icon: 'i-lucide-circle-check' })
      await reload()
      return true
    } catch (caught) {
      toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(caught), color: 'error', icon: 'i-lucide-circle-x' })
      return false
    }
  }

  /** Simpan data form: POST bila `id` kosong, PATCH bila ada. */
  async function save(id: string | null, body: Record<string, unknown>) {
    try {
      const response = await adminFetch<{ message: string }>(id ? `${url}/${id}` : url, { method: id ? 'PATCH' : 'POST', body })
      toast.add({ title: response.message, color: 'success', icon: 'i-lucide-circle-check' })
      await reload()
      return true
    } catch (caught) {
      toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(caught), color: 'error', icon: 'i-lucide-circle-x' })
      return false
    }
  }

  onMounted(reload)

  return { items, pending, error, reload, setStatus, save }
}
