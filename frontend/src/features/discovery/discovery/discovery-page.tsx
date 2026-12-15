import { useCallback, useState } from 'react'
import { generatePath, useNavigate } from 'react-router'

import { paths } from '@/app/router/paths'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useSession } from '@/features/auth'
import {
  openTradeConversation,
  TradeMatchDialog,
  useLikeTradeBook,
  useRequestLoan,
  type TradeMatch,
} from '@/features/matches'
import { isApiError } from '@/services/api'

import { FeedCardSkeleton } from './components/feed-card-skeleton'
import { SwipeDeck } from './components/swipe-deck'
import {
  LoanRequestToast,
  type LoanRequestNotice,
} from './components/loan-request-toast'
import type { FeedBook } from './discovery.types'
import { getFirstName } from './feed-item-format'
import { likedExamplesSnapshot, markExampleLiked } from './discovery.mock-data'
import { useBookFeed } from './discovery.queries'

export function DiscoveryPage() {
  const navigate = useNavigate()
  const session = useSession()
  const { mutateAsync: requestLoan } = useRequestLoan()
  const { mutateAsync: likeTrade } = useLikeTradeBook()
  const [notice, setNotice] = useState<LoanRequestNotice | null>(null)
  const [match, setMatch] = useState<TradeMatch | null>(null)
  const dismissNotice = useCallback(() => setNotice(null), [])
  const likeBook = useCallback(
    (item: FeedBook) => {
      // Exemplo: dá match na hora, sem chamar a API (match-troca RN-23).
      if (item.exampleMatch) {
        markExampleLiked(item.id)
        setMatch(item.exampleMatch)
        return
      }
      const hasLoan = item.shareTypes.includes('loan')
      const hasTrade = item.shareTypes.includes('trade')
      if (!hasLoan && !hasTrade) return
      const name = getFirstName(item.owner.name)
      void Promise.allSettled([
        hasLoan ? requestLoan(item.id) : null,
        hasTrade ? likeTrade({ book: item }) : null,
      ]).then(([loan, trade]) => {
        if (trade.status === 'fulfilled' && trade.value) {
          setMatch(trade.value)
          return
        }
        setNotice(hasLoan ? loanNotice(loan, name) : tradeNotice(trade, name))
      })
    },
    [likeTrade, requestLoan],
  )
  const [hiddenExampleIds] = useState(likedExamplesSnapshot)
  const feedQuery = useBookFeed(hiddenExampleIds)
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = feedQuery
  // A demonstração de curtir e pular toca só no primeiro carregamento da visita.
  const [introPending, setIntroPending] = useState(true)
  const endIntro = useCallback(() => setIntroPending(false), [])
  const cityName = session.data?.city.name ?? 'sua cidade'

  // Uma falha na página seguinte não pede de novo sozinha: espera o
  // "Tentar novamente" do fim do baralho.
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
      void fetchNextPage()
    }
  }, [fetchNextPage, hasNextPage, isFetchNextPageError, isFetchingNextPage])

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col pt-1">
      {feedQuery.isPending ? (
        <>
          <div className="relative max-h-150 min-h-0 flex-1">
            <FeedCardSkeleton />
          </div>
          <div className="mt-1.5 flex h-12 flex-none items-center justify-center">
            <Skeleton className="h-4 w-56" />
          </div>
        </>
      ) : feedQuery.data === undefined ? (
        <div
          className="mx-4 flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border p-6 text-center"
          role="alert"
        >
          <p className="text-base font-semibold">
            Não foi possível carregar os livros
          </p>
          <p className="text-sm text-muted-foreground">
            {isApiError(feedQuery.error) && feedQuery.error.status !== undefined
              ? feedQuery.error.message
              : 'Tente de novo em instantes.'}
          </p>
          <Button
            onClick={() => feedQuery.refetch()}
            disabled={feedQuery.isFetching}
          >
            {feedQuery.isFetching ? 'Tentando…' : 'Tentar novamente'}
          </Button>
        </div>
      ) : (
        <SwipeDeck
          items={feedQuery.data}
          cityName={cityName}
          playIntro={introPending}
          onIntroEnd={endIntro}
          hasMore={hasNextPage}
          loadingMore={isFetchingNextPage}
          loadMoreFailed={isFetchNextPageError}
          onNearEnd={loadMore}
          onRetryLoadMore={() => void fetchNextPage()}
          onLike={likeBook}
        />
      )}
      <TradeMatchDialog
        match={match}
        onOpenConversation={(opened) =>
          navigate(
            generatePath(paths.conversation, {
              conversationId: openTradeConversation(opened),
            }),
          )
        }
        onContinue={() => setMatch(null)}
      />
      {notice ? (
        <LoanRequestToast
          key={notice.id}
          notice={notice}
          onDismiss={dismissNotice}
        />
      ) : null}
    </div>
  )
}

function noticeId() {
  return crypto.randomUUID()
}

/** Aviso do pedido de empréstimo (emprestimo-livro RN-11, RN-12). */
function loanNotice(
  result: PromiseSettledResult<unknown>,
  name: string,
): LoanRequestNotice {
  const description = `${name} vê seu perfil e escolhe para quem emprestar. A resposta aparece em Matches, na aba Enviados.`
  if (result.status === 'fulfilled')
    return {
      id: noticeId(),
      title: `Pedido enviado para ${name}`,
      description,
      failed: false,
    }
  const error: unknown = result.reason
  const duplicate =
    isApiError(error) &&
    error.status === 409 &&
    error.code === 'LOAN_ALREADY_REQUESTED'
  return {
    id: noticeId(),
    title: duplicate
      ? 'Você já pediu este livro'
      : 'Não foi possível enviar o pedido',
    description: duplicate ? description : failureMessage(error),
    failed: !duplicate,
  }
}

/** Aviso da curtida de troca sem match (match-troca RN-13). */
function tradeNotice(
  result: PromiseSettledResult<unknown>,
  name: string,
): LoanRequestNotice {
  const description = `${name} vai ver sua estante. Se curtir um livro seu, dá match e a conversa abre.`
  if (result.status === 'fulfilled')
    return {
      id: noticeId(),
      title: 'Curtida enviada',
      description,
      failed: false,
    }
  const error: unknown = result.reason
  const duplicate =
    isApiError(error) &&
    error.status === 409 &&
    error.code === 'TRADE_ALREADY_LIKED'
  return {
    id: noticeId(),
    title: duplicate
      ? 'Você já curtiu este livro'
      : 'Não foi possível enviar a curtida',
    description: duplicate ? description : failureMessage(error),
    failed: !duplicate,
  }
}

function failureMessage(error: unknown) {
  return isApiError(error) && error.status !== undefined
    ? error.message
    : 'Tente de novo em instantes.'
}
