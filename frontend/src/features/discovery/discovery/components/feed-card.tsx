import { ArrowLeft, Bookmark, Camera, Heart, Sparkles } from 'lucide-react'
import type { CSSProperties } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { UserAvatar } from '@/components/user-avatar'
import { cn } from '@/lib/utils'

import type { FeedBook } from '../discovery.types'
import {
  getFirstName,
  shareTypeDotClassNames,
  shareTypeLabels,
  surfaceClassNames,
} from '../feed-item-format'

/** Os selos "Curti" e "Pular" leem a opacidade que o baralho define no card. */
const likeStampStyle = { opacity: 'var(--like-opacity, 0)' } as CSSProperties
const passStampStyle = { opacity: 'var(--pass-opacity, 0)' } as CSSProperties

interface FeedCardProps {
  item: FeedBook
  /** Cidade do usuário da sessão, a mesma dos donos dos livros do feed. */
  cityName: string
  photoIndex: number
  saved: boolean
  onToggleSaved: () => void
}

export function FeedCard({
  item,
  cityName,
  photoIndex,
  saved,
  onToggleSaved,
}: FeedCardProps) {
  const saveLabel = saved ? 'Remover dos salvos' : 'Salvar para depois'

  return (
    <Card className="h-full gap-0 rounded-3xl py-0 shadow-xl ring-border shadow-primary/10">
      <div
        className={cn(
          'relative min-h-0 flex-1 overflow-hidden',
          surfaceClassNames[item.surface],
        )}
      >
        <BookPhotos item={item} photoIndex={photoIndex} />

        <div className="absolute top-6 right-4 left-4 flex flex-wrap gap-1.5">
          {item.shareTypes.map((type) => (
            <Badge
              className="h-7 gap-1.5 bg-card px-3 text-sm font-semibold text-card-foreground"
              key={type}
            >
              <span
                className={cn(
                  'size-2 rounded-full',
                  shareTypeDotClassNames[type],
                )}
              />
              {shareTypeLabels[type]}
            </Badge>
          ))}
        </div>

        <span
          className="pointer-events-none absolute top-18 left-4.5 flex h-11 -rotate-8 items-center gap-2 rounded-xl bg-like px-4 text-lg font-bold tracking-wide text-like-foreground shadow-lg"
          style={likeStampStyle}
          aria-hidden="true"
        >
          <Heart className="size-5" fill="currentColor" />
          Curti
        </span>
        <span
          className="pointer-events-none absolute top-18 right-4.5 flex h-11 rotate-8 items-center gap-2 rounded-xl bg-primary px-4 text-lg font-bold tracking-wide text-primary-foreground shadow-lg"
          style={passStampStyle}
          aria-hidden="true"
        >
          <ArrowLeft className="size-5" strokeWidth={2.4} />
          Pular
        </span>
      </div>

      <CardContent className="flex flex-none flex-col px-5 pt-4 pb-4.5">
        <p className="flex items-center gap-1.5 text-sm font-medium text-brand-teal">
          <Sparkles className="size-3.5 flex-none" aria-hidden="true" />
          {item.shareTypes.includes('loan')
            ? `Emprestado por ${item.loanDays} dias`
            : 'Na sua cidade'}
        </p>
        <h2 className="mt-2 text-2xl leading-tight font-semibold tracking-tight">
          {item.title}
        </h2>
        <p className="mt-1 text-base text-muted-foreground">{item.author}</p>

        <div className="flex items-center gap-2.5 pt-4">
          <UserAvatar name={item.owner.name} colorSeed={item.owner.id} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold">
              {item.owner.name}
            </span>
            <span className="truncate text-sm text-muted-foreground">
              {cityName} · {item.condition}
            </span>
          </span>
          <Button
            className="size-11 rounded-full text-brand-link"
            variant="outline"
            size="icon-lg"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onToggleSaved}
            aria-pressed={saved}
            aria-label={saveLabel}
            title={saveLabel}
          >
            <Bookmark
              className="size-5"
              fill={saved ? 'currentColor' : 'none'}
              strokeWidth={2.2}
            />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function BookPhotos({
  item,
  photoIndex,
}: {
  item: FeedBook
  photoIndex: number
}) {
  const current = Math.min(photoIndex, item.photos.length - 1)
  const ownerFirstName = getFirstName(item.owner.name)

  return (
    <>
      {/* Todas as fotos ficam montadas, para já estarem baixadas quando a
          pessoa tocar para trocar. Só a atual aparece. */}
      {item.photos.map((photo, index) => (
        <img
          className={cn(
            'pointer-events-none absolute inset-0 size-full object-cover',
            index !== current && 'opacity-0',
          )}
          src={photo}
          alt={
            index === current
              ? `Foto de ${item.title} tirada por ${ownerFirstName}`
              : ''
          }
          draggable={false}
          key={photo}
        />
      ))}
      <div className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-shelf-board/40 to-transparent" />
      <div className="absolute inset-x-4 top-2.5 flex gap-1" aria-hidden="true">
        {item.photos.map((photo, index) => (
          <span
            className={cn(
              'h-0.75 flex-1 rounded-full',
              index === current ? 'bg-white' : 'bg-white/45',
            )}
            key={photo}
          />
        ))}
      </div>
      <span className="absolute bottom-3 left-3 flex h-7 items-center gap-1.5 rounded-full bg-shelf-board/80 px-2.5 text-xs font-medium text-white">
        <Camera className="size-3.5" aria-hidden="true" />
        Foto de {ownerFirstName} · {current + 1}/{item.photos.length}
      </span>
    </>
  )
}
