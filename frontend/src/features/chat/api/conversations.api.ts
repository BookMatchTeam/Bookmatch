import { createMockConversations } from './conversations.mock-data'
import type {
  ChatMessage,
  Conversation,
  ConversationSummary,
  SendMessageInput,
} from './conversations.types'

/** Atraso simulado, para as telas mostrarem o estado de carregamento. */
const MOCK_LATENCY_MS = 600

/** Texto da prévia de uma conversa que só tem o aviso de match. */
export const matchPreviewText = 'Deu match! Diga oi para combinar.'

/**
 * Conversas guardadas em memória: as mensagens enviadas e as conversas lidas
 * valem até recarregar a página.
 */
let mockConversations = createMockConversations()

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(resolve, ms)

    signal?.addEventListener('abort', () => {
      clearTimeout(timeout)
      reject(signal.reason)
    })
  })
}

function summarize(conversation: Conversation): ConversationSummary {
  const lastMessage = conversation.messages.at(-1)

  return {
    id: conversation.id,
    partner: conversation.partner,
    dealType: conversation.deal.type,
    book: conversation.deal.book,
    unreadCount: conversation.unreadCount,
    lastMessage:
      lastMessage?.kind === 'text'
        ? {
            text: lastMessage.text,
            sentAt: lastMessage.sentAt,
            fromMe: lastMessage.fromMe,
          }
        : {
            text: matchPreviewText,
            sentAt: lastMessage?.sentAt ?? new Date(0).toISOString(),
            fromMe: false,
          },
  }
}

function updateConversation(
  id: string,
  update: (conversation: Conversation) => Conversation,
) {
  mockConversations = mockConversations.map((conversation) =>
    conversation.id === id ? update(conversation) : conversation,
  )
}

/**
 * Lista as conversas, da mais recente para a mais antiga.
 *
 * TODO: trocar pelo `apiClient` quando o backend expuser as rotas de
 * mensagens. Por enquanto devolve dados de exemplo.
 */
export async function listConversations(
  signal?: AbortSignal,
): Promise<ConversationSummary[]> {
  await wait(MOCK_LATENCY_MS, signal)

  return mockConversations
    .map(summarize)
    .toSorted((a, b) => b.lastMessage.sentAt.localeCompare(a.lastMessage.sentAt))
}

/** Busca uma conversa com as mensagens; `null` quando ela não existe. */
export async function getConversation(
  id: string,
  signal?: AbortSignal,
): Promise<Conversation | null> {
  await wait(MOCK_LATENCY_MS, signal)

  return mockConversations.find((conversation) => conversation.id === id) ?? null
}

/** Zera as mensagens não lidas da conversa. */
export async function markConversationAsRead(id: string): Promise<void> {
  updateConversation(id, (conversation) => ({ ...conversation, unreadCount: 0 }))
}

export async function sendMessage({
  conversationId,
  text,
}: SendMessageInput): Promise<ChatMessage> {
  await wait(250)

  const message: ChatMessage = {
    id: crypto.randomUUID(),
    kind: 'text',
    text,
    sentAt: new Date().toISOString(),
    fromMe: true,
  }

  updateConversation(conversationId, (conversation) => ({
    ...conversation,
    messages: [...conversation.messages, message],
  }))

  return message
}
