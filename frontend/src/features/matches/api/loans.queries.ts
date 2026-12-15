import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useSession } from '@/features/auth'
import { bookshelfQueryKey } from '@/features/bookshelf'
import { conversationsQueryKey } from '@/features/chat'
import { bookFeedQueryKey } from '@/features/discovery'
import { isApiError } from '@/services/api'

import {
  approveLoanRequest,
  listBookLoanRequests,
  listReceivedLoans,
  listSentLoans,
  markLoanRequestsAsSeen,
  requestLoan,
} from './loans.api'

const loansQueryKey = ['matches', 'loans'] as const
const receivedQueryKey = [...loansQueryKey, 'received'] as const
const bookRequestsQueryKey = (bookId: string) =>
  [...loansQueryKey, 'book', bookId] as const

export function useReceivedLoans(enabled = true) {
  return useQuery({
    queryKey: receivedQueryKey,
    enabled,
    queryFn: ({ signal }) => listReceivedLoans(signal),
    refetchOnWindowFocus: 'always',
    refetchOnMount: 'always',
    refetchInterval: 60_000,
  })
}
export function useLoanRequestCount() {
  const session = useSession()
  const query = useReceivedLoans(Boolean(session.data))
  return query.data?.newCount ?? 0
}
export function useSentLoans(enabled: boolean) {
  return useQuery({
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    queryKey: [...loansQueryKey, 'sent'],
    queryFn: ({ signal }) => listSentLoans(signal),
    enabled,
  })
}
export function useBookLoanRequests(bookId: string) {
  return useQuery({
    refetchOnMount: 'always',
    queryKey: bookRequestsQueryKey(bookId),
    queryFn: ({ signal }) => listBookLoanRequests(bookId, signal),
    enabled: Boolean(bookId),
  })
}
export function useRequestLoan() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: requestLoan,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: [...loansQueryKey, 'sent'] }),
        // Mantém o índice do baralho atual e atualiza o feed na próxima visita.
        client.invalidateQueries({
          queryKey: bookFeedQueryKey,
          refetchType: 'none',
        }),
      ]),
  })
}
export function useMarkLoanRequestsAsSeen() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: markLoanRequestsAsSeen,
    onSuccess: () => client.invalidateQueries({ queryKey: receivedQueryKey }),
  })
}
export function useApproveLoanRequest(bookId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: approveLoanRequest,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: loansQueryKey }),
        client.invalidateQueries({ queryKey: conversationsQueryKey }),
        client.invalidateQueries({ queryKey: bookshelfQueryKey }),
      ])
    },
    onError: (error) => {
      if (isApiError(error) && error.status === 409)
        void client.invalidateQueries({
          queryKey: bookRequestsQueryKey(bookId),
        })
    },
  })
}
