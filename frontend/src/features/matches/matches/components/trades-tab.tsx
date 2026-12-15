import { X } from 'lucide-react'
import { generatePath, Link } from 'react-router'

import { paths } from '@/app/router/paths'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { UserAvatar } from '@/components/user-avatar'
import { cn } from '@/lib/utils'

import type { useReceivedTrades } from '../../api/trades.queries'
import { useDismissTradeLike } from '../../api/trades.queries'
import type { ReceivedTradeLike } from '../../api/trades.types'
import { LoansEmpty, LoansError } from '../../components/loans-feedback'
import { firstName, requestTime } from '../../lib/request-format'

/** Aba Trocas: quem curtiu seus livros de troca (match-troca RN-17). */
export function TradesTab({
  query,
}: {
  query: ReturnType<typeof useReceivedTrades>
}) {
  const dismiss = useDismissTradeLike()

  if (query.isPending)
    return (
      <div
        className="flex flex-col gap-3"
        role="status"
        aria-label="Carregando trocas"
      >
        <Skeleton className="h-36 rounded-3xl" />
        <Skeleton className="h-36 rounded-3xl" />
      </div>
    )
  if (query.isError)
    return (
      <LoansError
        message={query.error.message}
        retrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    )

  const { items, realError } = query.data
  return (
    <>
      {realError ? (
        <div
          className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm"
          role="alert"
        >
          <span>{realError}</span>
          <Button
            size="sm"
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? 'Tentando…' : 'Tentar novamente'}
          </Button>
        </div>
      ) : null}
      {dismiss.isError ? (
        <p className="text-sm text-destructive" role="alert">
          Não foi possível dispensar. {dismiss.error.message}
        </p>
      ) : null}
      {items.length ? (
        <ul className="flex flex-col gap-3" aria-label="Curtidas de troca">
          {items.map((like, index) => (
            <TradeLikeCard
              key={like.id}
              like={like}
              highlighted={index === 0}
              dismissing={dismiss.isPending && dismiss.variables === like.id}
              onDismiss={() => dismiss.mutate(like.id)}
            />
          ))}
        </ul>
      ) : (
        <LoansEmpty
          title="Nenhuma troca por enquanto"
          description="Quando alguém curtir um livro seu de troca, a pessoa aparece aqui."
        />
      )}
    </>
  )
}

function TradeLikeCard({
  like,
  highlighted,
  dismissing,
  onDismiss,
}: {
  like: ReceivedTradeLike
  highlighted: boolean
  dismissing: boolean
  onDismiss: () => void
}) {
  const name = firstName(like.liker.name)
  const article = like.liker.article ?? 'de'
  const count = like.likerTradeBookCount
  const possessive = like.liker.article === 'do' ? 'dele' : 'dela'

  return (
    <li
      className={cn(
        'flex flex-col gap-3.5 rounded-3xl border p-3.5',
        highlighted && 'border-brand-teal/40',
      )}
    >
      <div className="flex items-start gap-3">
        <span className="relative flex-none">
          <UserAvatar
            className="size-12 text-base"
            name={like.liker.name}
            colorSeed={like.liker.id}
            photoUrl={like.liker.photoUrl}
          />
          <img
            className="absolute -right-3 -bottom-2 h-9 w-6.5 rounded-sm bg-brand-mint object-cover shadow-sm ring-2 ring-background"
            src={like.book.photo || undefined}
            alt=""
          />
        </span>
        <div className="ml-3 flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-base leading-snug">
            <strong className="font-semibold">{like.liker.name}</strong> curtiu
            seu <strong className="font-semibold">{like.book.title}</strong>
          </p>
          <p className="text-sm text-muted-foreground">
            {requestTime(like.createdAt)} · {count}{' '}
            {count === 1 ? 'livro' : 'livros'}
            {like.example ? ` ${possessive}` : ''} para troca
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Link
          className={buttonVariants({
            className: 'h-11 flex-1 rounded-xl text-base font-semibold',
          })}
          to={generatePath(paths.tradeShelf, { likeId: like.id })}
        >
          Ver estante {article} {name}
        </Link>
        <Button
          className="size-11 rounded-xl"
          variant="outline"
          size="icon"
          aria-label={`Dispensar a curtida de ${name}`}
          disabled={dismissing}
          onClick={onDismiss}
        >
          <X className="size-5" />
        </Button>
      </div>
    </li>
  )
}
