import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  connectChatRealtime,
  parseRealtimeEvent,
  realtimeUrl,
  reconnectDelay,
  SESSION_EXPIRED_CLOSE_CODE,
  withMessage,
  type ChatRealtimeOptions,
  type RealtimeSocket,
} from './chat-realtime'
import type { Conversation } from './conversations.types'

class FakeSocket implements RealtimeSocket {
  onopen: (() => void) | null = null
  onmessage: ((event: { data: unknown }) => void) | null = null
  onclose: ((event: { code: number }) => void) | null = null
  closedWith: number | undefined
  readonly url: string
  constructor(url: string) {
    this.url = url
  }
  close(code?: number) {
    this.closedWith = code
  }
  open() {
    this.onopen?.()
  }
  receive(data: unknown) {
    this.onmessage?.({ data: JSON.stringify(data) })
  }
  drop(code = 1006) {
    this.onclose?.({ code })
  }
}

const textEvent = {
  type: 'message.created',
  conversationId: 'conversation',
  message: {
    id: 'm2',
    kind: 'TEXT',
    text: 'Oi',
    sentAt: '2026-12-14T16:05:00.000Z',
    fromMe: false,
  },
}

describe('realtimeUrl', () => {
  it('troca http por ws e https por wss, mantendo o caminho da API', () => {
    expect(realtimeUrl('http://localhost:3000/')).toBe(
      'ws://localhost:3000/api/realtime',
    )
    expect(realtimeUrl('https://api-bookmatch.galpao.tech/')).toBe(
      'wss://api-bookmatch.galpao.tech/api/realtime',
    )
  })
})

describe('reconnectDelay', () => {
  it('dobra a partir de 1 s até o limite de 30 s', () => {
    expect([0, 1, 2, 3, 4, 5, 10].map(reconnectDelay)).toEqual([
      1_000, 2_000, 4_000, 8_000, 16_000, 30_000, 30_000,
    ])
  })
})

describe('parseRealtimeEvent', () => {
  it('lê mensagem nova como mensagem de texto do chat', () => {
    expect(parseRealtimeEvent(JSON.stringify(textEvent))).toEqual({
      type: 'message.created',
      conversationId: 'conversation',
      message: {
        id: 'm2',
        kind: 'text',
        text: 'Oi',
        sentAt: '2026-12-14T16:05:00.000Z',
        fromMe: false,
      },
    })
  })

  it('lê conversa nova', () => {
    expect(
      parseRealtimeEvent(
        JSON.stringify({ type: 'conversation.created', conversationId: 'c' }),
      ),
    ).toEqual({ type: 'conversation.created', conversationId: 'c' })
  })

  it.each([
    'não é json',
    JSON.stringify(null),
    JSON.stringify({ type: 'outro', conversationId: 'c' }),
    JSON.stringify({ type: 'message.created', conversationId: 'c' }),
    JSON.stringify({ ...textEvent, message: { ...textEvent.message, kind: 'X' } }),
    JSON.stringify({ ...textEvent, conversationId: 1 }),
  ])('ignora formato desconhecido: %s', (data) => {
    expect(parseRealtimeEvent(data)).toBeNull()
  })
})

describe('withMessage', () => {
  const conversation: Conversation = {
    id: 'conversation',
    partner: { id: 'bia', name: 'Bia' },
    deal: {
      type: 'loan',
      status: 'Aprovado',
      book: { title: 'Torto arado', photo: '' },
      detail: '30 dias a partir da entrega',
    },
    unreadCount: 0,
    messages: [
      {
        id: 'm1',
        kind: 'text',
        text: 'Olá',
        sentAt: '2026-12-14T16:00:00.000Z',
        fromMe: true,
      },
      {
        id: 'm3',
        kind: 'text',
        text: 'Depois',
        sentAt: '2026-12-14T16:10:00.000Z',
        fromMe: true,
      },
    ],
  }
  const message = {
    id: 'm2',
    kind: 'text' as const,
    text: 'Oi',
    sentAt: '2026-12-14T16:05:00.000Z',
    fromMe: false,
  }

  it('insere a mensagem na ordem de envio', () => {
    expect(withMessage(conversation, message).messages.map((m) => m.id)).toEqual(
      ['m1', 'm2', 'm3'],
    )
  })

  it('não repete a mensagem que chegou pela resposta e pelo WebSocket', () => {
    const once = withMessage(conversation, message)
    expect(withMessage(once, message).messages).toHaveLength(3)
  })

  it('não cria conversa que não está em cache', () => {
    expect(withMessage(undefined, message)).toBeUndefined()
    expect(withMessage(null, message)).toBeNull()
  })
})

describe('connectChatRealtime', () => {
  let sockets: FakeSocket[]
  let resume: (() => void) | undefined
  let visible: boolean
  let onOpen: ReturnType<typeof vi.fn<() => void>>
  let onEvent: ReturnType<typeof vi.fn<ChatRealtimeOptions['onEvent']>>
  let onSessionExpired: ReturnType<typeof vi.fn<() => void>>
  let options: ChatRealtimeOptions

  beforeEach(() => {
    vi.useFakeTimers()
    sockets = []
    visible = true
    resume = undefined
    onOpen = vi.fn<() => void>()
    onEvent = vi.fn<ChatRealtimeOptions['onEvent']>()
    onSessionExpired = vi.fn<() => void>()
    options = {
      url: 'ws://localhost:3000/api/realtime',
      createSocket: (url) => {
        const socket = new FakeSocket(url)
        sockets.push(socket)
        return socket
      },
      onOpen,
      onEvent,
      onSessionExpired,
      isVisible: () => visible,
      onResume: (listener) => {
        resume = listener
        return () => {
          resume = undefined
        }
      },
    }
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('conecta, avisa a abertura e entrega os eventos válidos', () => {
    connectChatRealtime(options)
    sockets[0].open()
    sockets[0].receive(textEvent)
    sockets[0].receive({ type: 'desconhecido' })

    expect(sockets[0].url).toBe('ws://localhost:3000/api/realtime')
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onEvent).toHaveBeenCalledTimes(1)
    expect(onEvent.mock.calls[0][0]).toMatchObject({
      type: 'message.created',
    })
  })

  it('reconecta sozinho com espera crescente e zera a espera ao abrir', () => {
    connectChatRealtime(options)
    sockets[0].drop()
    vi.advanceTimersByTime(999)
    expect(sockets).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(sockets).toHaveLength(2)

    sockets[1].drop()
    vi.advanceTimersByTime(1_999)
    expect(sockets).toHaveLength(2)
    vi.advanceTimersByTime(1)
    expect(sockets).toHaveLength(3)

    sockets[2].open()
    expect(onOpen).toHaveBeenCalledTimes(1)
    sockets[2].drop()
    vi.advanceTimersByTime(1_000)
    expect(sockets).toHaveLength(4)
  })

  it('reconecta na hora quando o app volta ao primeiro plano', () => {
    connectChatRealtime(options)
    sockets[0].drop()
    resume?.()

    expect(sockets).toHaveLength(2)
    // A tentativa agendada não abre uma segunda conexão.
    vi.advanceTimersByTime(60_000)
    expect(sockets).toHaveLength(2)
  })

  it('não abre conexão extra ao voltar com a conexão ativa ou em segundo plano', () => {
    connectChatRealtime(options)
    resume?.()
    expect(sockets).toHaveLength(1)

    sockets[0].drop()
    visible = false
    resume?.()
    expect(sockets).toHaveLength(1)
  })

  it('para de reconectar e avisa quando a sessão expira', () => {
    connectChatRealtime(options)
    sockets[0].drop(SESSION_EXPIRED_CLOSE_CODE)
    vi.advanceTimersByTime(60_000)

    expect(onSessionExpired).toHaveBeenCalledTimes(1)
    expect(sockets).toHaveLength(1)
  })

  it('encerra a conexão e não reconecta depois de parar', () => {
    const stop = connectChatRealtime(options)
    stop()
    sockets[0].drop(1000)
    vi.advanceTimersByTime(60_000)

    expect(sockets[0].closedWith).toBe(1000)
    expect(sockets).toHaveLength(1)
    expect(resume).toBeUndefined()
  })
})
