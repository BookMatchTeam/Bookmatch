import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

import { ShelfScene } from './shelf-scene'

interface FeedEmptyStateProps {
  /** Distância maior para oferecer; sem ela o botão de ampliar some. */
  widerDistanceKm?: number
  onWidenDistance: () => void
  /** Só aparece quando há cards para rever. */
  onRestart?: () => void
}

export function FeedEmptyState({
  widerDistanceKm,
  onWidenDistance,
  onRestart,
}: FeedEmptyStateProps) {
  return (
    <Card className="absolute inset-x-4 top-0 bottom-3.5 gap-0 rounded-3xl py-0 ring-border">
      <ShelfScene className="h-1/2 shrink-0 bg-brand-mint">
        <img
          className="relative z-1 -mb-6 h-24 w-39"
          src="/illustrations/cat-lying-down.svg"
          alt=""
        />
      </ShelfScene>

      <div className="flex flex-1 flex-col items-center gap-2 px-6 py-5.5 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">
          Você viu tudo por perto
        </h2>
        <p className="text-base leading-snug text-muted-foreground">
          Aumente a distância ou volte mais tarde. Toda semana chegam livros
          novos.
        </p>

        <div className="mt-auto flex w-full flex-col items-center gap-1 pt-3">
          {widerDistanceKm ? (
            <Button
              className="h-13 w-full rounded-xl text-base font-semibold"
              onClick={onWidenDistance}
            >
              Ampliar para {widerDistanceKm} km
            </Button>
          ) : null}
          {onRestart ? (
            <Button
              className="h-11 text-base font-semibold text-brand-link"
              variant="link"
              onClick={onRestart}
            >
              Ver de novo do começo
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  )
}
