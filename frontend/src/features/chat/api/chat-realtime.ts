import type { ChatMessage, Conversation } from './conversations.types'

/** Código com que a API fecha o WebSocket quando a sessão expira. */
export const SESSION_EXPIRED_CLOSE_CODE = 4401

/** Endereço do WebSocket de tempo real a partir da URL da API. */
export function realtimeUrl(apiUrl: string) {
  const url = new URL('api/realtime', apiUrl)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url.toString()
}

/** Espera antes da tentativa `attempt` (0, 1, 2...): 1 s dobrando até 30 s. */
export function reconnectDelay(attempt: number) {
  return Math.min(30_000, 1_000 * 2 ** Math.max(0, attempt))
}

export type ChatRealtimeEvent =
  | {
      type: 'message.created'
      conversationId: string
      message: Extract<ChatMessage, { kind: 'text' }>
    }
  | { type: 'conversation.created'; conversationId: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Lê um evento recebido; `null` quando o formato não é conhecido. */
export function parseRealtimeEvent(data: unknown): ChatRealtimeEvent | null {
  let value: unknown
  try {
    value = typeof data === 'string' ? JSON.parse(data) : null
  } catch {
    return null
  }
  if (!isRecord(value) || typeof value.conversationId !== 'string') return null
  if (value.type === 'conversation.created')
    return { type: 'conversation.created', conversationId: value.conversationId }
  if (value.type !== 'message.created' || !isRecord(value.message)) return null
  const { id, kind, text, sentAt, fromMe } = value.message
  if (
    typeof id !== 'string' ||
    kind !== 'TEXT' ||
    typeof text !== 'string' ||
    typeof sentAt !== 'string' ||
    typeof fromMe !== 'boolean'
  )
    return null
  return {
    type: 'message.created',
    conversationId: value.conversationId,
    message: { id, kind: 'text', text, sentAt, fromMe },
  }
}

/**
 * Junta a mensagem à conversa sem repetir: a mesma mensagem chega pela
 * resposta do envio e pelo WebSocket. Mantém a ordem por envio.
 */
export function withMessage<T extends Conversation | null | undefined>(
  conversation: T,
  message: ChatMessage,
): T {
  if (!conversation) return conversation
  return {
    ...conversation,
    messages: [
      ...conversation.messages.filter((item) => item.id !== message.id),
      message,
    ].sort(
      (a, b) => a.sentAt.localeCompare(b.sentAt) || a.id.localeCompare(b.id),
    ),
  }
}

/** O que a conexão usa do `WebSocket` do navegador. */
export interface RealtimeSocket {
  onopen: (() => void) | null
  onmessage: ((event: { data: unknown }) => void) | null
  onclose: ((event: { code: number }) => void) | null
  close(code?: number): void
}

/** Adapta o `WebSocket` do navegador à interface usada pela conexão. */
export function createBrowserSocket(url: string): RealtimeSocket {
  const ws = new WebSocket(url)
  const socket: RealtimeSocket = {
    onopen: null,
    onmessage: null,
    onclose: null,
    close: (code) => ws.close(code),
  }
  ws.onopen = () => socket.onopen?.()
  ws.onmessage = (event) => socket.onmessage?.({ data: event.data })
  ws.onclose = (event) => socket.onclose?.({ code: event.code })
  return socket
}

export interface ChatRealtimeOptions {
  url: string
  createSocket: (url: string) => RealtimeSocket
  /** A cada conexão aberta, inclusive reconexões. */
  onOpen: () => void
  onEvent: (event: ChatRealtimeEvent) => void
  onSessionExpired: () => void
  /** Página visível, para reconectar ao voltar ao primeiro plano. */
  isVisible: () => boolean
  /** Registra `listener` para "voltou ao primeiro plano" e "rede voltou". */
  onResume: (listener: () => void) => () => void
}

/**
 * Abre a conexão e a mantém: reconecta com espera crescente quando ela cai,
 * e na hora quando o app volta ao primeiro plano ou a rede volta. Para quando
 * a sessão expira. Devolve a função que encerra tudo.
 */
export function connectChatRealtime(options: ChatRealtimeOptions) {
  let socket: RealtimeSocket | null = null
  let attempt = 0
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let stopped = false

  function connect() {
    clearTimeout(retryTimer)
    retryTimer = undefined
    if (stopped || socket) return
    const current = options.createSocket(options.url)
    socket = current
    current.onopen = () => {
      attempt = 0
      options.onOpen()
    }
    current.onmessage = (message) => {
      const event = parseRealtimeEvent(message.data)
      if (event) options.onEvent(event)
    }
    current.onclose = (event) => {
      if (socket === current) socket = null
      if (stopped) return
      if (event.code === SESSION_EXPIRED_CLOSE_CODE) {
        options.onSessionExpired()
        return
      }
      retryTimer = setTimeout(connect, reconnectDelay(attempt))
      attempt += 1
    }
  }

  const stopListening = options.onResume(() => {
    if (!options.isVisible() || socket) return
    attempt = 0
    connect()
  })
  connect()

  return () => {
    stopped = true
    clearTimeout(retryTimer)
    stopListening()
    const current = socket
    socket = null
    current?.close(1000)
  }
}
