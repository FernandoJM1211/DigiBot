/**
 * Jumlah masukan berstatus BARU untuk badge menu admin "Masukan" (K-23).
 * Dimuat saat layout admin tampil dan diperbarui oleh halaman Masukan setelah ada perubahan.
 */
export function useMasukanBaru() {
  const jumlah = useState<number>('masukan-baru', () => 0)

  async function refresh() {
    try {
      const response = await adminFetch<{ data: { jumlah: number } }>('/api/admin/masukan/baru')
      jumlah.value = response.data.jumlah
    } catch {
      // Badge hanya pelengkap; abaikan bila gagal (mis. sheet belum dibuat).
    }
  }

  return { jumlah, refresh }
}
