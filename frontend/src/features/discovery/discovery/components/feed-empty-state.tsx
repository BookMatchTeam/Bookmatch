import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

import { ShelfScene } from './shelf-scene'

export type FeedEndReason = 'empty' | 'seen-all' | 'load-failed'

interface FeedEmptyStateProps {
  reason: FeedEndReason
  cityName: string
  /** Volta ao primeiro card, quando a pessoa viu todos. */
  onRestart: () => void
  /** Pede de novo a página que falhou. */
  onRetry: () => void
  retrying: boolean
}

/** Fim do baralho: cidade sem livros, todos vistos ou falha ao carregar mais. */
export function FeedEmptyState({
  reason,
  cityName,
  onRestart,
  onRetry,
  retrying,
}: FeedEmptyStateProps) {
  const contents: Record<
    FeedEndReason,
    { title: string; description?: string }
  > = {
    empty: {
      title: `Ainda não há livros em ${cityName}`,
      description:
        'Quando alguém da sua cidade publicar um livro, ele aparece aqui.',
    },
    'seen-all': {
      title: `Você viu todos os livros de ${cityName}`,
      description: 'Volte mais tarde para ver os livros novos.',
    },
    'load-failed': {
      title: 'Não foi possível carregar mais livros',
    },
  }
  const content = contents[reason]

  return (
    <Card
      className="absolute inset-x-4 top-0 bottom-3.5 gap-0 rounded-3xl py-0 ring-border"
      role={reason === 'load-failed' ? 'alert' : undefined}
    >
      <ShelfScene className="min-h-28 flex-1 bg-brand-mint">
        <img
          className="relative z-1 -mb-6 h-24 w-39"
          src="/illustrations/cat-lying-down.svg"
          alt=""
        />
      </ShelfScene>

      <div className="flex flex-none flex-col items-center gap-2 px-6 py-5.5 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">
          {content.title}
        </h2>
        {content.description ? (
          <p className="text-base leading-snug text-muted-foreground">
            {content.description}
          </p>
        ) : null}

        {reason === 'empty' ? null : (
          <div className="flex w-full flex-col items-center gap-1 pt-4">
            {reason === 'load-failed' ? (
              <Button
                className="h-13 w-full rounded-xl text-base font-semibold"
                onClick={onRetry}
                disabled={retrying}
              >
                {retrying ? 'Tentando…' : 'Tentar novamente'}
              </Button>
            ) : (
              <Button
                className="h-11 text-base font-semibold text-brand-link"
                variant="link"
                onClick={onRestart}
              >
                Ver de novo do começo
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}
