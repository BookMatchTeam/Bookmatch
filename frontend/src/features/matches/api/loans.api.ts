import { apiClient } from '@/services/api'

import type {
  BookLoans,
  ReceivedLoans,
  RequestedLoan,
  SentLoans,
} from './loans.types'

export function requestLoan(bookId: string) {
  return apiClient.post<RequestedLoan>('api/loan-requests', { bookId })
}
export function listReceivedLoans(signal?: AbortSignal) {
  return apiClient.get<ReceivedLoans>('api/me/loan-requests/received', {
    signal,
  })
}
export function listBookLoanRequests(bookId: string, signal?: AbortSignal) {
  return apiClient.get<BookLoans>(`api/me/books/${bookId}/loan-requests`, {
    signal,
  })
}
/** Marca como vistos os pedidos que a tela de quem pediu mostrou (RN-18). */
export function markLoanRequestsAsSeen({
  bookId,
  requestIds,
}: {
  bookId: string
  requestIds: string[]
}) {
  return apiClient.post<void>(`api/me/books/${bookId}/loan-requests/seen`, {
    requestIds,
  })
}
export function approveLoanRequest(requestId: string) {
  return apiClient.post<{ conversationId: string }>(
    `api/loan-requests/${requestId}/approve`,
  )
}
export function listSentLoans(signal?: AbortSignal) {
  return apiClient.get<SentLoans>('api/me/loan-requests/sent', { signal })
}
