import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useSession } from '@/features/auth'
import { conversationsQueryKey } from '@/features/chat'
import { bookFeedQueryKey } from '@/features/discovery'

import {
  dismissTradeLike,
  getTradeShelf,
  likeTradeBook,
  listReceivedTrades,
} from './trades.api'

const tradesQueryKey = ['matches', 'trades'] as const
const receivedTradesQueryKey = [...tradesQueryKey, 'received'] as const
const tradeShelfQueryKey = (likeId: string) =>
  [...tradesQueryKey, 'shelf', likeId] as const

export function useReceivedTrades(enabled = true) {
  return useQuery({
    queryKey: receivedTradesQueryKey,
    enabled,
    queryFn: ({ signal }) => listReceivedTrades(signal),
    refetchOnWindowFocus: 'always',
    refetchOnMount: 'always',
    refetchInterval: 60_000,
  })
}

/** Curtidas de troca reais ainda sem resposta, para o badge (RN-18). */
export function useTradeLikeCount() {
  const session = useSession()
  const query = useReceivedTrades(Boolean(session.data))
  return query.data?.realCount ?? 0
}

export function useTradeShelf(likeId: string) {
  return useQuery({
    queryKey: tradeShelfQueryKey(likeId),
    queryFn: ({ signal }) => getTradeShelf(likeId, signal),
    enabled: Boolean(likeId),
    // O baralho não pode mudar com a pessoa arrastando os cards.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  })
}

export function useLikeTradeBook() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: likeTradeBook,
    onSuccess: (match) =>
      Promise.all([
        client.invalidateQueries({ queryKey: receivedTradesQueryKey }),
        // Mantém o índice do baralho atual e atualiza o feed na próxima visita.
        client.invalidateQueries({
          queryKey: bookFeedQueryKey,
          refetchType: 'none',
        }),
        match
          ? client.invalidateQueries({ queryKey: conversationsQueryKey })
          : null,
      ]),
  })
}

export function useDismissTradeLike() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: dismissTradeLike,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: receivedTradesQueryKey }),
  })
}
