import { ArrowLeftRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'

import type { TradeBook, TradeMatch } from '../api/trades.types'
import { firstName } from '../lib/request-format'
import './trade-match-dialog.css'

interface TradeMatchDialogProps {
  /** Match a mostrar; `null` fecha o modal. */
  match: TradeMatch | null
  onOpenConversation: (match: TradeMatch) => void
  /** "Continuar vendo": fechar pelo botão, pelo Esc ou por fora. */
  onContinue: () => void
}

/** Modal "Deu match!" da troca, com as duas capas (match-troca RN-15). */
export function TradeMatchDialog({
  match,
  onOpenConversation,
  onContinue,
}: TradeMatchDialogProps) {
  return (
    <Dialog
      open={match !== null}
      onOpenChange={(open) => !open && onContinue()}
    >
      {match ? (
        <MatchContent
          match={match}
          onOpenConversation={onOpenConversation}
          onContinue={onContinue}
        />
      ) : null}
    </Dialog>
  )
}

function MatchContent({
  match,
  onOpenConversation,
  onContinue,
}: {
  match: TradeMatch
  onOpenConversation: (match: TradeMatch) => void
  onContinue: () => void
}) {
  const name = firstName(match.partner.name)
  const article = match.partner.article ?? 'de'

  return (
    <DialogContent
      className="trade-match top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col items-center gap-0 overflow-y-auto rounded-none border-0 bg-primary/95 px-6 pt-[max(--spacing(16),env(safe-area-inset-top))] pb-8 text-primary-foreground ring-0 backdrop-blur-sm sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
      showCloseButton={false}
    >
      <p className="trade-match-title text-sm font-semibold tracking-[0.2em] text-brand-sky uppercase">
        Troca
      </p>
      <DialogTitle className="trade-match-title mt-1 text-center text-5xl leading-tight font-bold tracking-tight">
        Deu match!
      </DialogTitle>

      <div className="relative mt-8 flex w-full max-w-80 items-center justify-center gap-3">
        <span
          className="trade-match-burst pointer-events-none absolute top-[42%] left-1/2 size-28 rounded-full bg-listing-trade/40"
          aria-hidden="true"
        />
        <MatchCover
          className="trade-match-cover-left"
          book={match.myBook}
          label="Seu"
        />
        <span
          className="trade-match-swap relative z-1 -mx-6 -mt-7 flex size-14 flex-none items-center justify-center rounded-full bg-listing-trade text-white shadow-lg ring-4 ring-primary"
          aria-label="troca por"
        >
          <ArrowLeftRight className="size-6" strokeWidth={2.4} />
        </span>
        <MatchCover
          className="trade-match-cover-right"
          book={match.partnerBook}
          label={`${article === 'de' ? 'De' : article === 'da' ? 'Da' : 'Do'} ${name}`}
        />
      </div>

      <DialogDescription className="trade-match-rise mt-8 max-w-85 text-center text-lg leading-normal text-primary-foreground/90">
        Você e {name} querem trocar{' '}
        <strong className="font-semibold text-primary-foreground">
          {match.myBook.title}
        </strong>{' '}
        por{' '}
        <strong className="font-semibold text-primary-foreground">
          {match.partnerBook.title}
        </strong>
        . Uma conversa já foi aberta para vocês combinarem.
      </DialogDescription>

      <div className="trade-match-rise mt-auto flex w-full max-w-85 flex-col gap-2 pt-8">
        <Button
          className="h-13 rounded-2xl bg-primary-foreground text-base font-semibold text-primary hover:bg-primary-foreground/90"
          onClick={() => onOpenConversation(match)}
          autoFocus
        >
          Abrir conversa
        </Button>
        <Button
          className="h-12 text-base font-semibold text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
          variant="ghost"
          onClick={onContinue}
        >
          Continuar vendo
        </Button>
      </div>
    </DialogContent>
  )
}

function MatchCover({
  book,
  label,
  className,
}: {
  book: TradeBook
  label: string
  className: string
}) {
  return (
    <figure
      className={`${className} flex min-w-0 flex-1 flex-col items-center gap-2`}
    >
      <span className="flex aspect-3/4 w-full items-center justify-center overflow-hidden rounded-2xl bg-brand-mint shadow-xl ring-1 ring-white/20">
        {book.photo ? (
          <img className="size-full object-cover" src={book.photo} alt="" />
        ) : (
          <span className="px-3 text-center text-sm font-semibold text-primary">
            {book.title}
          </span>
        )}
      </span>
      <figcaption className="text-base text-primary-foreground/85">
        {label}
      </figcaption>
    </figure>
  )
}
