/**
 * Seret-lepas baris tabel untuk mengatur urutan (HTML5 drag & drop, tanpa dependency). Docs/08 K-17.
 *
 * `list` = baris yang sedang diurutkan (mis. semua kategori, atau pertanyaan dalam satu kategori).
 * Setelah dilepas: kolom `urutan` baris-baris itu diisi 1, 2, 3, ..., `items` diurutkan ulang di layar,
 * lalu id-nya dikirim ke `url` sebagai `{ ids }`. Bila gagal disimpan, daftar dimuat ulang dari server.
 *
 *   const reorder = useRowReorder({ items, list: () => filtered.value, getId: (row) => row.kategori_id,
 *     url: '/api/admin/kategori/urutan', reload })
 *   <tr v-bind="reorder.rowAttrs(indexDiList, aktif)">
 */
export function useRowReorder<T extends { urutan: string }>(options: {
  items: Ref<T[]>
  list: () => T[]
  getId: (row: T) => string
  url: string
  reload: () => Promise<void>
}) {
  const toast = useToast()
  const dragIndex = ref<number | null>(null)
  const overIndex = ref<number | null>(null)
  const saving = ref(false)

  function reset() {
    dragIndex.value = null
    overIndex.value = null
  }

  async function move(from: number, to: number) {
    if (from === to) return
    const list = [...options.list()]
    const [moved] = list.splice(from, 1)
    if (moved === undefined) return
    list.splice(to, 0, moved)

    // Terapkan di layar dulu.
    list.forEach((row, index) => { row.urutan = String(index + 1) })
    options.items.value = [...options.items.value].sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0))

    saving.value = true
    try {
      await adminFetch(options.url, { method: 'POST', body: { ids: list.map(options.getId) } })
      toast.add({ title: 'Urutan disimpan', color: 'success', icon: 'i-lucide-circle-check' })
    } catch (caught) {
      toast.add({ title: 'Urutan gagal disimpan', description: apiErrorMessage(caught), color: 'error', icon: 'i-lucide-circle-x' })
      await options.reload()
    } finally {
      saving.value = false
    }
  }

  /** Atribut & event untuk satu baris; `index` = posisi di `list` (bukan di halaman tabel). */
  function rowAttrs(index: number, enabled: boolean) {
    if (!enabled) return {}
    return {
      draggable: !saving.value,
      onDragstart: (event: DragEvent) => {
        dragIndex.value = index
        event.dataTransfer?.setData('text/plain', String(index))
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
      },
      onDragover: (event: DragEvent) => {
        if (dragIndex.value === null) return
        event.preventDefault()
        overIndex.value = index
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault()
        const from = dragIndex.value
        reset()
        if (from !== null) move(from, index)
      },
      onDragend: reset,
    }
  }

  /** Kelas penanda: baris yang diseret dipudarkan, baris tujuan diberi garis atas. */
  function rowClass(index: number) {
    return {
      'opacity-40': dragIndex.value === index,
      'bg-brand-a/5 shadow-[inset_0_2px_0_var(--color-brand-a)]': overIndex.value === index && dragIndex.value !== index,
    }
  }

  return { saving, rowAttrs, rowClass }
}
