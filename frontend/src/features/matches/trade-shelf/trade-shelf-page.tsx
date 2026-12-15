import { ChevronLeft } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import { generatePath, Link, useNavigate, useParams } from 'react-router'

import { paths } from '@/app/router/paths'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { UserAvatar } from '@/components/user-avatar'
import { useSession } from '@/features/auth'
import { SwipeDeck, type FeedBook } from '@/features/discovery'
import { isApiError } from '@/services/api'

import { openTradeConversation } from '../api/trades.api'
import { useLikeTradeBook, useTradeShelf } from '../api/trades.queries'
import type { ReceivedTradeLike, TradeMatch } from '../api/trades.types'
import { LoansEmpty } from '../components/loans-feedback'
import { TradeMatchDialog } from '../components/trade-match-dialog'
import { firstName } from '../lib/request-format'

const tradesTab = `${paths.matches}?aba=trocas`

/** Estante de troca de quem curtiu um livro seu (match-troca RN-19, RN-20). */
export function TradeShelfPage() {
  const { likeId = '' } = useParams()
  const navigate = useNavigate()
  const session = useSession()
  const shelf = useTradeShelf(likeId)
  const { mutateAsync: likeTrade } = useLikeTradeBook()
  const [index, setIndex] = useState(0)
  const [match, setMatch] = useState<TradeMatch | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  const likeBook = useCallback(
    (book: FeedBook) => {
      setFailure(null)
      likeTrade({ book, replyToLikeId: likeId })
        .then((created) => {
          if (created) setMatch(created)
        })
        .catch((error: unknown) =>
          setFailure(
            isApiError(error) && error.status !== undefined
              ? error.message
              : 'Não foi possível enviar a curtida. Tente de novo em instantes.',
          ),
        )
    },
    [likeId, likeTrade],
  )
  const noop = useCallback(() => {}, [])

  const like = shelf.data?.like
  const name = like ? firstName(like.liker.name) : ''
  const article = like?.liker.article ?? 'de'
  const total = shelf.data?.items.length ?? 0

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col">
      <header className="flex flex-none items-center gap-2 px-2 pt-1 pb-2">
        <Link
          className={buttonVariants({
            variant: 'ghost',
            size: 'icon',
            className: 'size-11 rounded-full',
          })}
          to={tradesTab}
          aria-label="Voltar para Trocas"
        >
          <ChevronLeft className="size-6" />
        </Link>
        {like ? (
          <>
            <div className="flex min-w-0 flex-1 flex-col">
              <h1 className="truncate text-lg font-semibold">
                Estante {article} {name}
              </h1>
              <p className="text-sm text-muted-foreground">
                Para troca ·{' '}
                {total > 0
                  ? `${Math.min(index + 1, total)} de ${total} ${total === 1 ? 'livro' : 'livros'}`
                  : 'nenhum livro'}
              </p>
            </div>
            <UserAvatar
              className="size-11 text-sm"
              name={like.liker.name}
              colorSeed={like.liker.id}
              photoUrl={like.liker.photoUrl}
            />
          </>
        ) : shelf.isPending ? (
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-28" />
          </div>
        ) : (
          <h1 className="text-lg font-semibold">Trocas</h1>
        )}
      </header>

      {shelf.isPending ? (
        <div className="flex flex-1 flex-col gap-3 px-4 pb-4" role="status">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="flex-1 rounded-3xl" />
        </div>
      ) : shelf.isError || !like ? (
        <Unavailable />
      ) : (
        <>
          <LikedBookBanner like={like} name={name} />
          {failure ? (
            <p
              className="mx-4 mb-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {failure}
            </p>
          ) : null}
          <SwipeDeck
            items={shelf.data.items}
            cityName={session.data?.city.name ?? 'sua cidade'}
            playIntro={false}
            onIntroEnd={noop}
            hasMore={false}
            loadingMore={false}
            loadMoreFailed={false}
            onNearEnd={noop}
            onRetryLoadMore={noop}
            onLike={likeBook}
            onIndexChange={setIndex}
            endState={
              <EndCard>
                <p className="text-xl font-semibold tracking-tight">
                  Você viu todos os livros {article} {name}
                </p>
                <Link className={buttonVariants()} to={tradesTab}>
                  Voltar para Trocas
                </Link>
              </EndCard>
            }
          />
        </>
      )}

      <TradeMatchDialog
        match={match}
        onOpenConversation={(opened) =>
          navigate(
            generatePath(paths.conversation, {
              conversationId: openTradeConversation(opened),
            }),
            { replace: true },
          )
        }
        onContinue={() => navigate(tradesTab, { replace: true })}
      />
    </div>
  )
}

function LikedBookBanner({
  like,
  name,
}: {
  like: ReceivedTradeLike
  name: string
}) {
  const { article } = like.liker
  const lead = article === 'do' ? 'O ' : article === 'da' ? 'A ' : ''
  const possessive =
    article === 'do' ? 'dele ' : article === 'da' ? 'dela ' : ''
  return (
    <div className="mx-4 mb-3 flex flex-none items-center gap-3 rounded-2xl bg-brand-mint px-3 py-2.5 text-sm leading-snug text-foreground">
      <img
        className="h-11 w-8 flex-none rounded-sm bg-background object-cover shadow-sm"
        src={like.book.photo || undefined}
        alt=""
      />
      <p>
        {lead}
        {name} curtiu seu <strong>{like.book.title}</strong>. Arraste para a
        direita o livro {possessive}que você quer em troca.
      </p>
    </div>
  )
}

function Unavailable() {
  return (
    <div className="flex flex-1 flex-col items-center px-4" role="alert">
      <LoansEmpty
        title="Esta curtida não está mais disponível"
        description="A pessoa pode ter dado match com você ou a curtida foi dispensada."
      />
      <Link className={buttonVariants()} to={tradesTab}>
        Voltar para Trocas
      </Link>
    </div>
  )
}

function EndCard({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-x-4 top-0 bottom-3.5 flex flex-col items-center justify-center gap-4 rounded-3xl border bg-card p-6 text-center">
      <img
        className="h-20 w-32"
        src="/illustrations/cat-lying-down.svg"
        alt=""
      />
      {children}
    </div>
  )
}
