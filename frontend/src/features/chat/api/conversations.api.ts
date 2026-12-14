import { apiClient, buildApiUrl, isApiError } from '@/services/api'
import type {
  ApiChatMessage,
  ApiConversation,
  ApiConversationSummary,
} from './conversations.response'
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

/** IDs dos exemplos são reservados; todas as demais conversas usam a API. */
export function isExampleConversation(id: string) {
  return mockConversations.some((conversation) => conversation.id === id)
}
function partnerFromApi(partner: ApiConversation['partner']) {
  return {
    ...partner,
    photoUrl: partner.photoUrl
      ? buildApiUrl(partner.photoUrl).toString()
      : null,
  }
}
function bookFromApi(book: ApiConversation['loan']['book']) {
  return {
    title: book.title,
    photo: book.coverUrl ? buildApiUrl(book.coverUrl).toString() : '',
  }
}
function summaryFromApi(row: ApiConversationSummary): ConversationSummary {
  return {
    id: row.id,
    partner: partnerFromApi(row.partner),
    dealType: 'loan',
    book: bookFromApi(row.book),
    unreadCount: row.unreadCount,
    lastMessage: {
      text:
        row.lastMessage.kind === 'LOAN_APPROVED'
          ? 'Empréstimo aprovado'
          : (row.lastMessage.text ?? ''),
      sentAt: row.lastMessage.sentAt,
      fromMe: row.lastMessage.fromMe,
    },
  }
}
function conversationFromApi(row: ApiConversation): Conversation {
  return {
    id: row.id,
    partner: partnerFromApi(row.partner),
    deal: {
      type: 'loan',
      status: 'Aprovado',
      book: bookFromApi(row.loan.book),
      detail: `${row.loan.loanDays} dias a partir da entrega`,
    },
    unreadCount: row.unreadCount,
    messages: row.messages.map((message) =>
      message.kind === 'TEXT'
        ? {
            id: message.id,
            kind: 'text',
            text: message.text ?? '',
            sentAt: message.sentAt,
            fromMe: message.fromMe,
          }
        : {
            id: message.id,
            kind: 'loan-approved',
            sentAt: message.sentAt,
            myRole: row.myRole,
            loanDays: row.loan.loanDays,
            partnerName: row.partner.name,
            bookTitle: row.loan.book.title,
          },
    ),
  }
}
export async function listConversations(
  signal?: AbortSignal,
): Promise<{ items: ConversationSummary[]; realError: string | null }> {
  const examples = mockConversations.map(summarize)
  try {
    const response = await apiClient.get<{ items: ApiConversationSummary[] }>(
      'api/conversations',
      { signal },
    )
    return {
      items: [...examples, ...response.items.map(summaryFromApi)].sort((a, b) =>
        b.lastMessage.sentAt.localeCompare(a.lastMessage.sentAt),
      ),
      realError: null,
    }
  } catch (error) {
    if (signal?.aborted || (isApiError(error) && error.status === 401))
      throw error
    return {
      items: examples.sort((a, b) =>
        b.lastMessage.sentAt.localeCompare(a.lastMessage.sentAt),
      ),
      realError: 'Não foi possível carregar suas conversas',
    }
  }
}
export async function getConversation(
  id: string,
  signal?: AbortSignal,
): Promise<Conversation | null> {
  if (isExampleConversation(id)) {
    await wait(MOCK_LATENCY_MS, signal)
    return (
      mockConversations.find((conversation) => conversation.id === id) ?? null
    )
  }
  try {
    return conversationFromApi(
      await apiClient.get<ApiConversation>(`api/conversations/${id}`, {
        signal,
      }),
    )
  } catch (error) {
    // Conversa de outra pessoa, inexistente ou com ID inválido: a tela mostra
    // "Conversa não encontrada" em vez de um erro com nova tentativa.
    if (isApiError(error) && (error.status === 404 || error.status === 422))
      return null
    throw error
  }
}
export async function markConversationAsRead(id: string): Promise<void> {
  if (isExampleConversation(id)) {
    updateConversation(id, (conversation) => ({
      ...conversation,
      unreadCount: 0,
    }))
    return
  }
  await apiClient.post<void>(`api/conversations/${id}/read`)
}
export async function sendMessage({
  conversationId,
  text,
}: SendMessageInput): Promise<ChatMessage> {
  if (!isExampleConversation(conversationId)) {
    const message = await apiClient.post<ApiChatMessage>(
      `api/conversations/${conversationId}/messages`,
      { text },
    )
    return {
      id: message.id,
      kind: 'text',
      text: message.text ?? '',
      sentAt: message.sentAt,
      fromMe: message.fromMe,
    }
  }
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
