import { createExampleLoanConversation } from '@/features/chat'
import { apiClient, isApiError } from '@/services/api'

import {
  approveExampleRequest,
  exampleBookLoans,
  isExampleLoan,
  listExampleReceived,
  listExampleSent,
  markExampleRequestsAsSeen,
} from './loans.mock-data'
import type {
  ApiReceivedLoans,
  ApiSentLoans,
  BookLoans,
  ReceivedLoans,
  RequestedLoan,
  SentLoans,
} from './loans.types'

/** Atraso simulado dos exemplos, para as telas mostrarem o carregamento. */
const EXAMPLE_LATENCY_MS = 400

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

/** Falhas que não podem virar só um aviso ao lado dos exemplos. */
function mustRethrow(error: unknown, signal?: AbortSignal) {
  return signal?.aborted || (isApiError(error) && error.status === 401)
}

export function requestLoan(bookId: string) {
  return apiClient.post<RequestedLoan>('api/loan-requests', { bookId })
}

/**
 * Aba Pedidos: o livro de exemplo vem antes dos reais (RN-37). Se os reais
 * falharem, o exemplo continua na tela com o aviso de falha.
 */
export async function listReceivedLoans(
  signal?: AbortSignal,
): Promise<ReceivedLoans> {
  const examples = listExampleReceived().map((item) => ({
    ...item,
    example: true,
  }))
  const exampleNewCount = examples.reduce(
    (total, item) => total + item.newCount,
    0,
  )
  try {
    const response = await apiClient.get<ApiReceivedLoans>(
      'api/me/loan-requests/received',
      { signal },
    )
    return {
      newCount: response.newCount,
      tabNewCount: response.newCount + exampleNewCount,
      items: [
        ...examples,
        ...response.items.map((item) => ({ ...item, example: false })),
      ],
      realError: null,
    }
  } catch (error) {
    if (mustRethrow(error, signal)) throw error
    return {
      newCount: 0,
      tabNewCount: exampleNewCount,
      items: examples,
      realError: 'Não foi possível carregar seus pedidos',
    }
  }
}

export async function listBookLoanRequests(
  bookId: string,
  signal?: AbortSignal,
): Promise<BookLoans> {
  if (isExampleLoan(bookId)) {
    await wait(EXAMPLE_LATENCY_MS)
    const loans = exampleBookLoans(bookId)
    if (!loans) throw new Error('Este livro não está mais disponível.')
    return loans
  }
  return apiClient.get<BookLoans>(`api/me/books/${bookId}/loan-requests`, {
    signal,
  })
}

/** Marca como vistos os pedidos que a tela de quem pediu mostrou (RN-18). */
export async function markLoanRequestsAsSeen({
  bookId,
  requestIds,
}: {
  bookId: string
  requestIds: string[]
}) {
  if (isExampleLoan(bookId)) {
    markExampleRequestsAsSeen(requestIds)
    return
  }
  await apiClient.post<void>(`api/me/books/${bookId}/loan-requests/seen`, {
    requestIds,
  })
}

/**
 * Aprova um pedido. O de exemplo é aprovado sem chamar a API e abre uma
 * conversa de exemplo com a mensagem automática de aprovação (RN-37).
 */
export async function approveLoanRequest(
  requestId: string,
): Promise<{ conversationId: string }> {
  if (isExampleLoan(requestId)) {
    const approved = approveExampleRequest(requestId)
    if (!approved) throw new Error('Este pedido não está mais disponível.')
    return {
      conversationId: createExampleLoanConversation({
        partner: { id: approved.requester.id, name: approved.requester.name },
        book: { title: approved.book.title, photo: approved.book.coverUrl },
        loanDays: approved.book.loanDays ?? 0,
      }),
    }
  }
  return apiClient.post<{ conversationId: string }>(
    `api/loan-requests/${requestId}/approve`,
  )
}

/**
 * Aba Enviados: os exemplos vêm antes dos reais (RN-38). Se os reais
 * falharem, os exemplos continuam na tela com o aviso de falha.
 */
export async function listSentLoans(signal?: AbortSignal): Promise<SentLoans> {
  const examples = listExampleSent().map((item) => ({
    ...item,
    example: true,
  }))
  try {
    const response = await apiClient.get<ApiSentLoans>(
      'api/me/loan-requests/sent',
      { signal },
    )
    return {
      items: [
        ...examples,
        ...response.items.map((item) => ({ ...item, example: false })),
      ],
      realError: null,
    }
  } catch (error) {
    if (mustRethrow(error, signal)) throw error
    return {
      items: examples,
      realError: 'Não foi possível carregar seus pedidos enviados',
    }
  }
}
