import { ArrowRightLeft } from 'lucide-react'

import type { ChatBook, Deal } from '../../api/conversations.types'
import { dealLabels } from '../../lib/conversation-format'

function DealCover({ book }: { book: ChatBook }) {
  return (
    <img
      className="h-12 w-8.5 flex-none rounded-sm bg-brand-mint object-cover"
      src={book.photo}
      alt=""
    />
  )
}

/** Livro da negociação, fixado no topo da conversa. */
export function DealCard({ deal }: { deal: Deal }) {
  return (
    <section
      className="mx-3 mt-2.5 flex flex-none items-center gap-3 rounded-2xl border bg-card px-3 py-2.5 shadow-sm shadow-primary/5"
      aria-label="Livro da conversa"
    >
      <span className="flex flex-none items-center gap-1.5">
        <DealCover book={deal.book} />
        {deal.offeredBook ? (
          <>
            <ArrowRightLeft
              className="size-4 text-brand-teal"
              strokeWidth={2.2}
              aria-label="troca por"
            />
            <DealCover book={deal.offeredBook} />
          </>
        ) : null}
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          <span className="inline-flex h-5 flex-none items-center rounded-full bg-brand-mint px-2 text-xs font-semibold text-brand-pine">
            {dealLabels[deal.type]}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {deal.status}
          </span>
        </span>
        <span className="truncate text-sm font-semibold">{deal.book.title}</span>
        <span className="truncate text-xs text-soft-foreground">
          {deal.detail}
        </span>
      </span>

      {/* Ainda sem tela de detalhes da negociação, como na referência. */}
      <button
        className="flex-none rounded-md px-1 text-sm font-semibold text-brand-link hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        type="button"
      >
        Ver
      </button>
    </section>
  )
}
