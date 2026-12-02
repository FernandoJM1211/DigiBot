import { BOT_NAME, ORG_NAME } from '#shared/utils/app-info'
import type { ChatAnswer, ChatAskResult, ChatHistoryTurn, ChatMenuCategory } from '#shared/types/chat'
import { FEEDBACK, type Feedback } from '#shared/utils/status'

/**
 * Alur percakapan DigiBot (docs/01):
 * salam → pilih kategori, ATAU langsung ketik pertanyaan →
 *   ketikan dicocokkan dengan FAQ (fuzzy): jawaban FAQ + konfirmasi / saran FAQ / jawaban AI →
 * "ada pertanyaan lain?" → ...
 *
 * Riwayat tampil disimpan di localStorage browser peserta (berlaku STORAGE_MAX_AGE_MS).
 * Memori untuk AI: 5 tanya-jawab terakhir yang terjawab; server hanya memakainya untuk pertanyaan lanjutan (docs/08 K-14).
 */

export type ChatAction = 'menu' | 'kategori' | 'sesuai' | 'tanya-ai'

export type ChatOption =
  | { kind: 'kategori', id: string, label: string, description: string, icon: string, count: number }
  | { kind: 'pertanyaan', id: string, label: string, kategoriId: string }
  | {
    kind: 'aksi'
    action: ChatAction
    label: string
    icon: string
    kategoriId?: string
    /** Pertanyaan asli peserta (untuk "sesuai" / "tanya-ai"). */
    question?: string
    /** Log jawaban FAQ yang dikonfirmasi (feedback Ya/Bukan). */
    logId?: string
    logRef?: string
    /** Pesan jawaban FAQ yang dikonfirmasi. */
    answerMessageId?: string
  }

export type ChatMessage = {
  id: string
  from: 'bot' | 'user'
  text: string
  options?: ChatOption[]
  /** Jawaban yang bisa dinilai 👍/👎. */
  answer?: { logId: string, logRef: string, feedback?: Feedback, sending?: boolean }
  /** Teks awal pesan WhatsApp bila tombol WA ditampilkan. */
  waText?: string
  /** Pertanyaan yang dijawab pesan ini; diisi hanya bila jawabannya dipakai sebagai memori AI. */
  qa?: string
  createdAt: number
}

const STORAGE_KEY = 'digibot:chat:v2'
const SESSION_KEY = 'digibot:sesi'
const STORAGE_MAX_AGE_MS = 24 * 60 * 60_000
const MEMORY_PAIRS = 5

function greetingByHour(hour: number): string {
  if (hour >= 4 && hour < 11) return 'Selamat pagi'
  if (hour >= 11 && hour < 15) return 'Selamat siang'
  if (hour >= 15 && hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

function getSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(SESSION_KEY, id)
  }
  return id
}

export function useChat(menu: Ref<ChatMenuCategory[]>) {
  const messages = ref<ChatMessage[]>([])
  const busy = ref(false)
  const toast = useToast()

  /* ---------------------------- opsi ---------------------------- */

  const menuOption: ChatOption = { kind: 'aksi', action: 'menu', label: 'Kategori Lain', icon: 'i-lucide-layout-grid' }

  const categoryOptions = (): ChatOption[] => menu.value.map((kategori) => ({
    kind: 'kategori',
    id: kategori.id,
    label: kategori.nama,
    description: kategori.deskripsi,
    icon: kategori.ikon,
    count: kategori.pertanyaan.length,
  }))

  function push(message: Omit<ChatMessage, 'id' | 'createdAt'>): ChatMessage {
    const created = { ...message, id: newId(), createdAt: Date.now() }
    messages.value.push(created)
    return messages.value[messages.value.length - 1] ?? created
  }

  /* ---------------------------- alur ---------------------------- */

  function start() {
    const greeting = greetingByHour(new Date().getHours())
    const hasMenu = menu.value.length > 0

    push({
      from: 'bot',
      text: `${greeting}! 👋 Saya **${BOT_NAME}**, asisten virtual ${ORG_NAME}.\n\n`
        + (hasMenu
          ? 'Silakan pilih **kategori dan pertanyaan** yang tersedia di bawah ini, atau langsung **tulis pertanyaan Anda** pada kolom di bawah.'
          : 'Silakan tulis pertanyaan Anda pada kolom di bawah.'),
      options: categoryOptions(),
    })
  }

  function askAnythingElse(kategoriId?: string) {
    const kategori = kategoriId ? menu.value.find((item) => item.id === kategoriId) : undefined

    push({
      from: 'bot',
      text: 'Apakah ada pertanyaan lain? 😊 Pilih kategori, atau langsung tulis pertanyaan Anda.',
      options: [
        ...(kategori ? [{ kind: 'aksi', action: 'kategori', label: `Pertanyaan ${kategori.nama} Lain`, icon: kategori.ikon, kategoriId: kategori.id } satisfies ChatOption] : []),
        menuOption,
      ],
    })
  }

  function showCategory(kategoriId: string) {
    const kategori = menu.value.find((item) => item.id === kategoriId)

    if (!kategori) {
      push({ from: 'bot', text: 'Maaf, kategori tersebut sudah tidak tersedia. Silakan pilih kategori lain.', options: categoryOptions() })
      return
    }

    push({
      from: 'bot',
      text: `Berikut pertanyaan seputar **${kategori.nama}**. Silakan pilih pertanyaan yang sesuai:`,
      options: [
        ...kategori.pertanyaan.map((item): ChatOption => ({ kind: 'pertanyaan', id: item.id, label: item.pertanyaan, kategoriId: kategori.id })),
        menuOption,
      ],
    })
  }

  async function selectOption(option: ChatOption) {
    if (busy.value) return

    if (option.kind === 'kategori') {
      push({ from: 'user', text: option.label })
      showCategory(option.id)
      return
    }

    if (option.kind === 'pertanyaan') {
      await askFaq(option)
      return
    }

    switch (option.action) {
      case 'kategori':
        if (option.kategoriId) showCategory(option.kategoriId)
        break
      case 'menu':
        push({ from: 'bot', text: 'Silakan pilih kategori pertanyaan, atau langsung tulis pertanyaan Anda:', options: categoryOptions() })
        break
      case 'sesuai':
        confirmFaqMatch(option)
        break
      case 'tanya-ai':
        await rejectFaqMatch(option)
        break
    }
  }

  /* --------------------------- jawaban --------------------------- */

  const waTextFor = (question: string) => `Halo Admin ${ORG_NAME}, saya ingin bertanya: ${question}`

  function pushAnswer(data: ChatAnswer, question: string) {
    // Sapaan/terima kasih: tanpa 👍/👎, tidak masuk memori AI, langsung tawarkan kategori.
    if (data.bukanPertanyaan) {
      push({ from: 'bot', text: data.jawaban, options: categoryOptions() })
      return
    }

    push({
      from: 'bot',
      text: data.jawaban,
      // Arahan ke WhatsApp bukan jawaban → tanpa 👍/👎 (sudah otomatis masuk "Perlu Perhatian" di statistik).
      answer: data.logId && !data.tampilkanWa ? { logId: data.logId, logRef: data.logRef } : undefined,
      waText: data.tampilkanWa ? waTextFor(question) : undefined,
      qa: data.tampilkanWa ? undefined : question,
    })
  }

  function pushError(error: unknown, question: string) {
    push({ from: 'bot', text: `Maaf, terjadi kendala: ${apiErrorMessage(error)}`, waText: waTextFor(question) })
  }

  async function askFaq(option: Extract<ChatOption, { kind: 'pertanyaan' }>) {
    push({ from: 'user', text: option.label })
    busy.value = true

    try {
      const response = await $fetch<{ data: ChatAnswer }>('/api/chat/faq', {
        method: 'POST',
        body: { pertanyaanId: option.id, sesiId: getSessionId() },
      })
      pushAnswer(response.data, option.label)
    } catch (error) {
      pushError(error, option.label)
    } finally {
      busy.value = false
    }

    askAnythingElse(option.kategoriId)
  }

  /** 3 tanya-jawab terakhir yang terjawab, sebagai memori singkat AI. */
  function buildHistory(): ChatHistoryTurn[] {
    return messages.value
      .filter((message) => message.from === 'bot' && message.qa)
      .slice(-MEMORY_PAIRS)
      .flatMap((message): ChatHistoryTurn[] => [
        { role: 'user', text: message.qa ?? '' },
        { role: 'model', text: message.text },
      ])
  }

  /** Pertanyaan ketikan peserta. `skipFaq` = peserta sudah menolak jawaban/saran FAQ. */
  async function askFree(text: string, options: { skipFaq?: boolean } = {}) {
    const question = text.trim()
    if (!question || busy.value) return

    const history = buildHistory()
    if (!options.skipFaq) push({ from: 'user', text: question })
    busy.value = true

    let result: ChatAskResult | null = null
    try {
      const response = await $fetch<{ data: ChatAskResult }>('/api/chat/ask', {
        method: 'POST',
        body: { pertanyaan: question, riwayat: history, sesiId: getSessionId(), lewatiFaq: Boolean(options.skipFaq) },
      })
      result = response.data
    } catch (error) {
      pushError(error, question)
    } finally {
      busy.value = false
    }

    if (!result) {
      askAnythingElse()
      return
    }

    if (result.tipe === 'faq') {
      const answerMessage = push({
        from: 'bot',
        text: `Saya menemukan jawaban dari pertanyaan yang mirip:\n**${result.pertanyaanFaq}**\n\n${result.jawaban}`,
      })
      push({
        from: 'bot',
        text: 'Apakah jawaban ini sesuai dengan yang Anda maksud?',
        options: [
          { kind: 'aksi', action: 'sesuai', label: 'Ya, sesuai', icon: 'i-lucide-check', question, kategoriId: result.kategoriId, logId: result.logId, logRef: result.logRef, answerMessageId: answerMessage.id },
          { kind: 'aksi', action: 'tanya-ai', label: 'Bukan, tanya AI', icon: 'i-lucide-sparkles', question, logId: result.logId, logRef: result.logRef },
        ],
      })
      return
    }

    if (result.tipe === 'saran') {
      push({
        from: 'bot',
        text: 'Apakah maksud Anda salah satu pertanyaan berikut?',
        options: [
          ...result.saran.map((item): ChatOption => ({ kind: 'pertanyaan', id: item.id, label: item.pertanyaan, kategoriId: item.kategoriId })),
          { kind: 'aksi', action: 'tanya-ai', label: 'Bukan, tanya AI', icon: 'i-lucide-sparkles', question },
        ],
      })
      return
    }

    pushAnswer(result, question)
    if (!result.bukanPertanyaan) askAnythingElse()
  }

  function confirmFaqMatch(option: Extract<ChatOption, { kind: 'aksi' }>) {
    push({ from: 'user', text: 'Ya, sesuai' })

    // Jawaban yang dikonfirmasi ikut menjadi memori AI.
    const answerMessage = messages.value.find((message) => message.id === option.answerMessageId)
    if (answerMessage && option.question) answerMessage.qa = option.question

    if (option.logId && option.logRef) postFeedback(option.logId, option.logRef, FEEDBACK.SUKA)
    askAnythingElse(option.kategoriId)
  }

  async function rejectFaqMatch(option: Extract<ChatOption, { kind: 'aksi' }>) {
    push({ from: 'user', text: 'Bukan, tanya AI' })

    if (option.logId && option.logRef) postFeedback(option.logId, option.logRef, FEEDBACK.TIDAK)
    if (option.question) await askFree(option.question, { skipFaq: true })
  }

  /* -------------------------- penilaian -------------------------- */

  /** Feedback tanpa notifikasi (konfirmasi Ya/Bukan). Kegagalan diabaikan. */
  function postFeedback(logId: string, logRef: string, feedback: Feedback) {
    $fetch('/api/chat/feedback', { method: 'POST', body: { logId, logRef, feedback } }).catch(() => null)
  }

  async function sendFeedback(message: ChatMessage, feedback: Feedback) {
    if (!message.answer || message.answer.feedback || message.answer.sending) return

    message.answer.sending = true
    try {
      await $fetch('/api/chat/feedback', {
        method: 'POST',
        body: { logId: message.answer.logId, logRef: message.answer.logRef, feedback },
      })
      message.answer.feedback = feedback
    } catch (error) {
      toast.add({ title: 'Penilaian belum terkirim', description: apiErrorMessage(error), color: 'error', icon: 'i-lucide-circle-x' })
    } finally {
      message.answer.sending = false
    }
  }

  function restart() {
    messages.value = []
    localStorage.removeItem(STORAGE_KEY)
    start()
  }

  /* -------------------------- penyimpanan -------------------------- */

  function restore(): boolean {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as { savedAt: number, messages: ChatMessage[] } | null
      if (!saved || Date.now() - saved.savedAt > STORAGE_MAX_AGE_MS || !Array.isArray(saved.messages) || saved.messages.length === 0) {
        return false
      }
      messages.value = saved.messages.map((message) => ({
        ...message,
        answer: message.answer ? { ...message.answer, sending: false } : undefined,
      }))
      return true
    } catch {
      return false
    }
  }

  onMounted(() => {
    // Riwayat format lama (v1) tidak dipakai lagi.
    localStorage.removeItem('digibot:chat:v1')
    if (!restore()) start()

    watch(messages, (value) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: Date.now(), messages: value }))
    }, { deep: true })
  })

  return { messages, busy, selectOption, askFree, sendFeedback, restart }
}
