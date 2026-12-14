import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import { paths } from '@/app/router/paths'
import { cn } from '@/lib/utils'

import type { OfferedBook } from '../../api/bookshelf.types'
import { shareTypeDotClassNames, shareTypeLabels } from '../../lib/share-type'
import { describeOfferedBook, type OfferedSealTone } from '../bookshelf-format'

const sealClassNames: Record<OfferedSealTone, string> = {
  match: 'bg-notification text-notification-foreground',
  busy: 'bg-primary text-primary-foreground',
  paused: 'bg-card text-muted-foreground',
}

export function OfferedTab({ books }: { books: OfferedBook[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
      <li>
        <AddBookCard />
      </li>
      {books.map((book) => (
        <li key={book.id}>
          <OfferedBookCard book={book} />
        </li>
      ))}
    </ul>
  )
}

function AddBookCard() {
  return (
    <Link
      className="flex h-51 flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-brand-teal/40 bg-brand-mint p-4 text-center transition-colors hover:border-brand-teal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      to={paths.addBook}
    >
      <span className="flex size-13 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Plus className="size-6" strokeWidth={2.4} aria-hidden="true" />
      </span>
      <span className="text-base font-semibold">Adicionar livro</span>
      <span className="text-xs leading-snug text-muted-foreground">
        Tire 2 fotos e publique em 1 minuto
      </span>
    </Link>
  )
}

function OfferedBookCard({ book }: { book: OfferedBook }) {
  const { seal, status, highlighted } = describeOfferedBook(book)
  const [mainType] = book.shareTypes
  // Foto que não carrega (404): o card fica com o espaço da capa vazio.
  const [photoFailed, setPhotoFailed] = useState(false)

  return (
    <article
      className={cn(
        'flex flex-col gap-2',
        book.status === 'paused' && 'opacity-60',
      )}
    >
      <div className="relative h-37.5 overflow-hidden rounded-2xl bg-brand-mint">
        {book.photo && !photoFailed ? (
          <img
            className="size-full object-cover"
            src={book.photo}
            alt={`Sua foto de ${book.title}`}
            loading="lazy"
            onError={() => setPhotoFailed(true)}
          />
        ) : null}
        {mainType ? (
          <span className="absolute top-2 left-2 flex h-6 items-center gap-1.5 rounded-full bg-card px-2.5 text-xs font-semibold text-card-foreground">
            <span
              className={cn(
                'size-1.75 rounded-full',
                shareTypeDotClassNames[mainType],
              )}
            />
            {book.shareTypes.map((type) => shareTypeLabels[type]).join(' · ')}
          </span>
        ) : null}
        {seal ? (
          <span
            className={cn(
              'absolute right-2 bottom-2 flex h-6 items-center rounded-full px-2.5 text-xs font-semibold',
              sealClassNames[seal.tone],
            )}
          >
            {seal.label}
          </span>
        ) : null}
      </div>
      <h3 className="truncate text-sm font-semibold">{book.title}</h3>
      <p
        className={cn(
          '-mt-1 text-sm leading-snug',
          highlighted ? 'text-brand-link' : 'text-muted-foreground',
        )}
      >
        {status}
      </p>
    </article>
  )
}
