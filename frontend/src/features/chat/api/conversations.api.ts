import { apiClient, buildApiUrl, isApiError } from '@/services/api'
import type {
  ApiChatBook,
  ApiChatMessage,
  ApiConversation,
  ApiConversationSummary,
} from './conversations.response'
import { createMockConversations } from './conversations.mock-data'
import type {
  ChatMessage,
  Conversation,
  ConversationSummary,
  ExampleLoanApproval,
  ExampleTradeMatch,
  SendMessageInput,
} from './conversations.types'

/** Atraso simulado, para as telas mostrarem o estado de carregamento. */
const MOCK_LATENCY_MS = 600

/** Texto da prévia de uma conversa que só tem o aviso de match. */
export const matchPreviewText = 'Deu match! Diga oi para combinar.'
/** Prévia de uma conversa que só tem a mensagem de aprovação (RN-34). */
const loanApprovedPreviewText = 'Empréstimo aprovado'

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
            text:
              lastMessage?.kind === 'loan-approved'
                ? loanApprovedPreviewText
                : matchPreviewText,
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
function bookFromApi(book: ApiChatBook) {
  return {
    title: book.title,
    photo: book.coverUrl ? buildApiUrl(book.coverUrl).toString() : '',
  }
}
function summaryFromApi(row: ApiConversationSummary): ConversationSummary {
  return {
    id: row.id,
    partner: partnerFromApi(row.partner),
    dealType: row.type === 'TRADE' ? 'trade' : 'loan',
    book: bookFromApi(row.book),
    unreadCount: row.unreadCount,
    lastMessage: {
      text:
        row.lastMessage.kind === 'LOAN_APPROVED'
          ? loanApprovedPreviewText
          : row.lastMessage.kind === 'TRADE_MATCHED'
            ? matchPreviewText
            : (row.lastMessage.text ?? ''),
      sentAt: row.lastMessage.sentAt,
      fromMe: row.lastMessage.fromMe,
    },
  }
}
function dealFromApi(row: ApiConversation): Conversation['deal'] {
  if (row.trade) {
    return {
      type: 'trade',
      status: 'Deu match',
      book: bookFromApi(row.trade.partnerBook),
      offeredBook: bookFromApi(row.trade.myBook),
      detail: `pelo seu ${row.trade.myBook.title}`,
    }
  }
  return {
    type: 'loan',
    status: 'Aprovado',
    book: bookFromApi(row.loan!.book),
    detail: `${row.loan!.loanDays} dias a partir da entrega`,
  }
}
function messageFromApi(
  row: ApiConversation,
  message: ApiChatMessage,
): ChatMessage {
  if (message.kind === 'TEXT')
    return {
      id: message.id,
      kind: 'text',
      text: message.text ?? '',
      sentAt: message.sentAt,
      fromMe: message.fromMe,
    }
  if (message.kind === 'TRADE_MATCHED')
    return {
      id: message.id,
      kind: 'trade-matched',
      sentAt: message.sentAt,
      partnerName: row.partner.name,
      myBookTitle: row.trade?.myBook.title ?? '',
      partnerBookTitle: row.trade?.partnerBook.title ?? '',
    }
  return {
    id: message.id,
    kind: 'loan-approved',
    sentAt: message.sentAt,
    myRole: row.myRole ?? 'BORROWER',
    loanDays: row.loan?.loanDays ?? 0,
    partnerName: row.partner.name,
    bookTitle: row.loan?.book.title ?? '',
  }
}
function conversationFromApi(row: ApiConversation): Conversation {
  return {
    id: row.id,
    partner: partnerFromApi(row.partner),
    deal: dealFromApi(row),
    unreadCount: row.unreadCount,
    messages: row.messages.map((message) => messageFromApi(row, message)),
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

/**
 * Cria a conversa de exemplo aberta por um match de troca de exemplo, com a
 * mensagem automática de match (match-troca RN-23 a RN-25). Fica só na
 * memória da tela, como as demais conversas de exemplo.
 */
export function createExampleTradeConversation(
  match: ExampleTradeMatch,
): string {
  const id = `exemplo-troca-${crypto.randomUUID()}`

  mockConversations = [
    {
      id,
      partner: match.partner,
      deal: {
        type: 'trade',
        status: 'Deu match',
        book: match.partnerBook,
        offeredBook: match.myBook,
        detail: `pelo seu ${match.myBook.title}`,
      },
      unreadCount: 0,
      messages: [
        {
          id: `${id}-match`,
          kind: 'trade-matched',
          sentAt: new Date().toISOString(),
          partnerName: match.partner.name,
          myBookTitle: match.myBook.title,
          partnerBookTitle: match.partnerBook.title,
        },
      ],
    },
    ...mockConversations,
  ]

  return id
}

/**
 * Cria a conversa de exemplo aberta pela aprovação de um pedido de exemplo,
 * com a mensagem automática de aprovação do ponto de vista de quem empresta
 * (emprestimo-livro RN-37). Fica só na memória da tela.
 */
export function createExampleLoanConversation(
  approval: ExampleLoanApproval,
): string {
  const id = `exemplo-emprestimo-${crypto.randomUUID()}`

  mockConversations = [
    {
      id,
      partner: approval.partner,
      deal: {
        type: 'loan',
        status: 'Aprovado',
        book: approval.book,
        detail: `${approval.loanDays} dias a partir da entrega`,
      },
      unreadCount: 0,
      messages: [
        {
          id: `${id}-aprovado`,
          kind: 'loan-approved',
          sentAt: new Date().toISOString(),
          myRole: 'LENDER',
          loanDays: approval.loanDays,
          partnerName: approval.partner.name,
          bookTitle: approval.book.title,
        },
      ],
    },
    ...mockConversations,
  ]

  return id
}
