import { CONTENT_STATUS } from '../../shared/utils/status'
import { CATEGORY_ICONS, DEFAULT_CATEGORY_ICON } from '../../shared/utils/icons'
import { LIMITS } from '../../shared/utils/limits'

/** Validasi body form konten admin. Semua field wajib dikirim (form selalu mengirim data lengkap). */

type Body = Record<string, unknown> | null | undefined

function parseStatus(value: unknown) {
  return requireOneOf(value, [CONTENT_STATUS.ACTIVE, CONTENT_STATUS.INACTIVE, CONTENT_STATUS.DELETED], 'Status')
}

export function parseKategoriBody(body: Body) {
  const ikon = typeof body?.ikon === 'string' && CATEGORY_ICONS.some((icon) => icon.value === body.ikon)
    ? body.ikon
    : DEFAULT_CATEGORY_ICON

  return {
    nama: requireText(body?.nama, 'Nama kategori', LIMITS.kategoriNama),
    deskripsi: requireText(body?.deskripsi, 'Deskripsi', LIMITS.kategoriDeskripsi, { allowEmpty: true }),
    ikon,
    // Urutan diatur lewat seret-lepas (`/api/admin/<konten>/urutan`), bukan dari form (K-17).
    ...(body && 'urutan' in body ? { urutan: optionalOrder(body.urutan) } : {}),
    status: parseStatus(body?.status),
  }
}

/** Body pengurutan ulang: `{ ids: string[] }` sesuai urutan baru. */
export function parseOrderBody(body: Body): string[] {
  const ids = body?.ids
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500
    || !ids.every((id) => typeof id === 'string' && /^[A-Za-z0-9-]{1,64}$/.test(id))
    || new Set(ids).size !== ids.length) {
    throw createError({ statusCode: 400, statusMessage: 'Daftar urutan tidak valid.' })
  }
  return ids as string[]
}

export function parsePertanyaanBody(body: Body) {
  return {
    kategori_id: requireText(body?.kategoriId, 'Kategori', 64),
    pertanyaan: requireText(body?.pertanyaan, 'Pertanyaan', LIMITS.faqPertanyaan),
    jawaban: requireText(body?.jawaban, 'Jawaban', LIMITS.faqJawaban),
    ...(body && 'urutan' in body ? { urutan: optionalOrder(body.urutan) } : {}),
    status: parseStatus(body?.status),
  }
}

export function parsePengetahuanBody(body: Body) {
  return {
    judul: requireText(body?.judul, 'Judul', LIMITS.pengetahuanJudul),
    isi: requireText(body?.isi, 'Isi pengetahuan', LIMITS.pengetahuanIsi),
    ...(body && 'urutan' in body ? { urutan: optionalOrder(body.urutan) } : {}),
    status: parseStatus(body?.status),
  }
}

/** Body PATCH yang hanya mengubah status (aktif/nonaktif/hapus). */
export function isStatusOnly(body: Body): boolean {
  return Boolean(body) && Object.keys(body as object).length === 1 && 'status' in (body as object)
}

export function parseStatusBody(body: Body) {
  return { status: parseStatus(body?.status) }
}
