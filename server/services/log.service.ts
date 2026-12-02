import { appendLog, generateLogId, updateLogFeedback, type LogRecord } from '../repositories/log-chat.repository'

/**
 * Pencatatan log chat. Kegagalan menulis log TIDAK boleh menggagalkan jawaban ke peserta.
 *
 * `logRef` = "<nomor baris>.<tanda tangan HMAC>" agar feedback bisa langsung menulis ke baris
 * yang tepat tanpa membaca seluruh sheet, dan tidak bisa dipalsukan untuk baris lain.
 */
export async function recordChatLog(entry: Omit<LogRecord, 'log_id' | 'feedback' | 'created_at' | 'updated_at'>) {
  const now = new Date().toISOString()
  const logId = generateLogId()

  try {
    const rowNumber = await appendLog({ ...entry, log_id: logId, feedback: '', created_at: now, updated_at: now })
    if (!rowNumber) return { logId: '', logRef: '' }

    return { logId, logRef: `${rowNumber}.${sign(`${logId}:${rowNumber}`)}` }
  } catch (error) {
    console.error('[log] Gagal menyimpan log chat:', error)
    return { logId: '', logRef: '' }
  }
}

export async function saveFeedback(logId: string, logRef: string, feedback: string): Promise<void> {
  const [rowText, signature] = logRef.split('.')
  const rowNumber = Number(rowText)

  if (!Number.isInteger(rowNumber) || rowNumber < 2 || !signature || !verifySignature(`${logId}:${rowNumber}`, signature)) {
    throw createError({ statusCode: 400, statusMessage: 'Referensi jawaban tidak valid.' })
  }

  const updated = await updateLogFeedback(rowNumber, logId, feedback)
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Jawaban tidak ditemukan.' })
  }
}
