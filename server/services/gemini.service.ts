import type { ChatHistoryTurn } from '../../shared/types/chat'

/**
 * Pemanggil Gemini API (REST, tanpa SDK) dengan fallback bertahap antar-model.
 *
 * Urutan model dari env GEMINI_MODELS (dipisah koma); urutan yang disepakati ada di docs/02 (K-21).
 * Model pertama dicoba lebih dulu. Bila kena limit (429), eror server, timeout, atau jawaban kosong,
 * pindah ke model berikutnya. Model yang kena limit "diistirahatkan" sementara (cooldown) agar
 * permintaan berikutnya langsung memakai model lain tanpa menunggu.
 */

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
const REQUEST_TIMEOUT_MS = 25_000
/** Batas total satu pertanyaan (semua model dicoba); sisa waktu dibagikan ke model berikutnya. */
const TOTAL_BUDGET_MS = 45_000
const DEFAULT_COOLDOWN_MS = 60_000
/** Model sedang penuh (503 "high demand"): dilewati sebentar agar peserta tidak ikut menunggu. */
const BUSY_COOLDOWN_MS = 30_000
const DEFAULT_MODELS = [
  'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview',
  'gemini-4-hydrogen', 'gemini-3.6-flash', 'gemini-3.8-flash',
]

/** Waktu (epoch ms) sampai kapan model dilewati. */
const cooldownUntil = new Map<string, number>()

export class AllModelsFailedError extends Error {
  constructor(public readonly attempts: string[]) {
    super(`Semua model Gemini gagal: ${attempts.join('; ')}`)
  }
}

export function getModelChain(): string[] {
  const fromEnv = (process.env.GEMINI_MODELS ?? '')
    .split(',')
    .map((model) => model.trim())
    .filter((model) => /^[a-z0-9.-]{3,64}$/i.test(model))

  return fromEnv.length > 0 ? fromEnv : DEFAULT_MODELS
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string, thought?: boolean }[] }, finishReason?: string }[]
  promptFeedback?: { blockReason?: string }
  error?: { message?: string, details?: { retryDelay?: string }[] }
}

/**
 * Sisa waktu sampai kuota harian Gemini di-reset (tengah malam waktu Pasifik, ±15.00 WIB) + 1 menit.
 */
export function msUntilDailyReset(now = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  const elapsed = ((get('hour') % 24) * 3600 + get('minute') * 60 + get('second')) * 1000
  return 86_400_000 - elapsed + 60_000
}

/** Lama cooldown dari pesan 429 Google (RetryInfo.retryDelay, mis. "37s"); kuota harian sampai di-reset. */
function cooldownFrom(body: GeminiResponse | null): number {
  const message = body?.error?.message ?? ''
  if (/per ?day|PerDay|daily/i.test(message)) return msUntilDailyReset()

  const retryDelay = body?.error?.details?.find((detail) => detail.retryDelay)?.retryDelay
  const seconds = retryDelay ? Number.parseFloat(retryDelay) : Number.NaN

  return Number.isFinite(seconds) ? Math.max(5_000, seconds * 1_000) : DEFAULT_COOLDOWN_MS
}

export async function generateWithFallback(input: {
  systemPrompt: string
  history: ChatHistoryTurn[]
  question: string
  /** Pengaturan tambahan (mis. jawaban JSON untuk rangkuman insight, K-27). Default = pengaturan chat. */
  config?: { temperature?: number, maxOutputTokens?: number, responseMimeType?: string, responseSchema?: unknown }
  /** Batas waktu total semua model (ms). Default 45 dtk. */
  budgetMs?: number
  /** Bila false, jawaban dianggap gagal dan model berikutnya dicoba (mis. JSON tidak valid). */
  accept?: (text: string) => boolean
}): Promise<{ text: string, model: string }> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new AllModelsFailedError(['GEMINI_API_KEY belum dikonfigurasi'])

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: input.systemPrompt }] },
    contents: [
      ...input.history.map((turn) => ({ role: turn.role, parts: [{ text: turn.text }] })),
      { role: 'user', parts: [{ text: input.question }] },
    ],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 2048,
      ...input.config,
    },
  })
  const budget = input.budgetMs ?? TOTAL_BUDGET_MS

  const attempts: string[] = []
  const now = Date.now()
  const chain = getModelChain()
  // Model yang sedang cooldown dilewati, kecuali semuanya sedang cooldown (tetap dicoba berurutan).
  const ready = chain.filter((model) => (cooldownUntil.get(model) ?? 0) <= now)
  const models = ready.length > 0 ? ready : chain

  for (const model of models) {
    const remaining = budget - (Date.now() - now)
    if (remaining < 3_000) {
      attempts.push(`${model}: dilewati (batas waktu total habis)`)
      break
    }

    try {
      const response = await fetch(`${API_BASE}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body,
        signal: AbortSignal.timeout(Math.min(REQUEST_TIMEOUT_MS, remaining)),
      })

      const data = await response.json().catch(() => null) as GeminiResponse | null

      if (!response.ok) {
        if (response.status === 429) cooldownUntil.set(model, Date.now() + cooldownFrom(data))
        if (response.status === 503) cooldownUntil.set(model, Date.now() + BUSY_COOLDOWN_MS)
        // Model tidak tersedia untuk project ini (mis. sudah dihentikan Google) → lewati sampai reset harian.
        if (response.status === 404 || response.status === 403) cooldownUntil.set(model, Date.now() + msUntilDailyReset())
        attempts.push(`${model}: HTTP ${response.status} ${data?.error?.message?.slice(0, 120) ?? ''}`.trim())
        continue
      }

      const text = (data?.candidates?.[0]?.content?.parts ?? [])
        .filter((part) => !part.thought && part.text)
        .map((part) => part.text)
        .join('')
        .trim()

      if (!text) {
        attempts.push(`${model}: jawaban kosong (${data?.candidates?.[0]?.finishReason ?? data?.promptFeedback?.blockReason ?? '-'})`)
        continue
      }

      if (input.accept && !input.accept(text)) {
        attempts.push(`${model}: format jawaban tidak sesuai`)
        continue
      }

      cooldownUntil.delete(model)
      return { text, model }
    } catch (error) {
      attempts.push(`${model}: ${(error as Error).name === 'TimeoutError' ? 'timeout' : (error as Error).message}`)
    }
  }

  throw new AllModelsFailedError(attempts)
}
